import { NextRequest, NextResponse } from "next/server"
import { randomBytes } from "crypto"
import { desc } from "drizzle-orm"
import { db } from "@/lib/db"
import { vmAuthorized } from "@/lib/geo-check"
import { countFilled, ensureTable, personFit } from "@/lib/person-fit/db"

// Venture OS side of "подбор бизнеса под человека" (lib/person-fit/db.ts), for the VM token only.
//   GET  /api/vos/fit            → all links: token, label, stage, how many answers, when sent
//   POST /api/vos/fit {label}    → a new secret link

export const dynamic = "force-dynamic"

export async function GET(req: NextRequest) {
  if (!vmAuthorized(req.headers.get("authorization"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 })
  await ensureTable()
  const rows = await db.select().from(personFit).orderBy(desc(personFit.createdAt)).limit(200)
  return NextResponse.json({
    items: rows.map((r) => ({
      token: r.token,
      label: r.label,
      stage: r.stage,
      note: r.note,
      filled: countFilled(r.answers),
      has_razbor: !!r.razborHtml,
      submitted_at: r.submittedAt,
      stage_at: r.stageAt,
      updated_at: r.updatedAt,
      created_at: r.createdAt,
    })),
  })
}

export async function POST(req: NextRequest) {
  if (!vmAuthorized(req.headers.get("authorization"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 })
  const body = (await req.json().catch(() => ({}))) as { label?: unknown }
  const label = String(body.label ?? "").trim().slice(0, 120)
  if (!label) return NextResponse.json({ error: "label required" }, { status: 400 })
  await ensureTable()
  // Starts with a letter or digit: a leading "-" would read as an option in the VOS command line.
  let token = randomBytes(12).toString("base64url")
  while (!/^[A-Za-z0-9]/.test(token)) token = randomBytes(12).toString("base64url")
  await db.insert(personFit).values({ token, label })
  return NextResponse.json({ token, url: `https://www.itgrows.ai/fit/${token}` })
}
