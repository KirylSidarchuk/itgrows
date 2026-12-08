import { NextRequest, NextResponse } from "next/server"
import { Resend } from "resend"
import { db } from "@/lib/db"
import { sql } from "drizzle-orm"
import { notifyOwner } from "@/lib/telegram"

// Public: a request to join the closed beta of the Reddit planner. Stored first, announced
// second, the same order as /api/business/lead, so a mail outage cannot lose a request.
export const dynamic = "force-dynamic"

const clean = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max)

// Robots post this form too. 08.12.2026, 16:26 UTC: oasisrefresh@aol.com, "https://tchkwb.com", goal
// "KwkcBLqdQHPvzFQBRxMxjcsm", posted straight to this route with no page view, in the same second as four robot opens
// of /pay/1497. The form (app/reddit/RequestForm.tsx) now sends how long it was open (ms) and a field people never
// see (beta_hp). Not a person: the hidden field filled, no ms (not sent from the form) or under 2 seconds. The text
// itself is not judged: a real goal can be one odd word, and a dropped request is never seen again.
function spamReason(body: Record<string, unknown>): string | null {
  if (clean(body.beta_hp, 200)) return "hidden-field"
  const ms = Number(body.ms)
  if (!Number.isFinite(ms) || ms <= 0) return "no-form"
  if (ms < 2000) return "too-fast"
  return null
}

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>
  try {
    body = (await req.json()) as Record<string, unknown>
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 })
  }

  const email = clean(body.email, 200)
  const website = clean(body.website, 300)
  const goal = clean(body.goal, 2000)
  if (!email.includes("@") || website.length < 4) {
    return NextResponse.json({ error: "Email and website are required" }, { status: 400 })
  }

  const spam = spamReason(body)
  const request = { email, website, goal, ...(spam ? { spam } : {}) }
  await db
    .execute(sql`
      INSERT INTO analytics_events (event, path, props)
      VALUES ('reddit_beta_request', '/reddit', ${JSON.stringify(request)}::jsonb)`)
    .catch(() => {})
  // Kept for the record, announced nowhere; the robot is told the same "ok" as a person.
  if (spam) return NextResponse.json({ ok: true })

  notifyOwner(`Reddit beta request: ${email}\n${website}\nGoal: ${goal || "—"}`)

  try {
    const resend = new Resend(process.env.RESEND_API_KEY)
    const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]!))
    await resend.emails.send({
      from: "ItGrows.ai <noreply@itgrows.ai>",
      to: "kiryl.sidarchuk@gmail.com",
      replyTo: email,
      subject: `[Reddit beta] ${website} — ${email}`,
      html: `<p><strong>Email:</strong> ${esc(email)}</p>
<p><strong>Website:</strong> ${esc(website)}</p>
<p><strong>Goal:</strong></p>
<p>${esc(goal).replace(/\n/g, "<br>") || "—"}</p>`,
    })
  } catch {
    // Already stored and announced in Telegram.
  }

  return NextResponse.json({ ok: true })
}
