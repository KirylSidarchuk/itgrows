import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { sql } from "drizzle-orm"
import { auth } from "@/auth"
import { classify } from "@/lib/botfilter"

// Ingestion endpoint for first-party product analytics. Best-effort, never throws to the client.
// Resolves the logged-in user server-side (JWT session — no DB hit); anon_id stitches pre-login.
// Who it was (visitor_kind): one rule for itgrows.ai, kiryls.com and youmoir.com since 23 Dec 2026 (VOS 393,
// lib/botfilter.ts, built in venture_os/botfilter, not edited by hand): human, bot, ai, own (our own machines).
// The address is only checked against the lists and never stored; why it was not a person goes to props.vk_why,
// so a buyer behind a VPN counted as a bot can be noticed. Counts before and after that day do not compare.

export async function POST(req: NextRequest) {
  try {
    const b = (await req.json()) as { event?: string; path?: string; anon_id?: string; props?: unknown }
    if (!b?.event) return NextResponse.json({ ok: false })

    let uid: string | null = null
    try {
      const session = await auth()
      uid = session?.user?.id ?? null
    } catch {}

    // Read from the request, not the payload — a client can claim anything, a header is what the
    // caller actually sent.
    const ua = req.headers.get("user-agent") ?? ""
    const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim()
    const who = classify(ip, ua)
    const props = b.props && typeof b.props === "object" && !Array.isArray(b.props) ? (b.props as Record<string, unknown>) : {}
    const stored = who.why ? { ...props, vk_why: who.why.slice(0, 60) } : props

    await db.execute(sql`
      INSERT INTO analytics_events (user_id, anon_id, event, path, props, visitor_kind, user_agent)
      VALUES (
        ${uid},
        ${(b.anon_id ?? "").slice(0, 64) || null},
        ${String(b.event).slice(0, 64)},
        ${String(b.path ?? "").slice(0, 300)},
        ${JSON.stringify(stored)}::jsonb,
        ${who.kind},
        ${ua.slice(0, 300) || null}
      )`)

    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ ok: false })
  }
}
