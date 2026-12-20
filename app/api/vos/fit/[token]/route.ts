import { NextRequest, NextResponse } from "next/server"
import { eq } from "drizzle-orm"
import { db } from "@/lib/db"
import { vmAuthorized } from "@/lib/geo-check"
import { findFit, personFit, STAGE_KEYS } from "@/lib/person-fit/db"

// One link, for Venture OS only (VM token):
//   GET  → everything, answers included
//   POST {stage?, note?, razbor_html?} → move the step the person sees, leave a note, upload the analysis.
//        The analysis is shown to the person only at stage "ready", which VOS sets after Kiryl's yes.

export const dynamic = "force-dynamic"

export async function GET(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  if (!vmAuthorized(req.headers.get("authorization"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 })
  const { token } = await params
  const row = await findFit(token)
  if (!row) return NextResponse.json({ error: "not_found" }, { status: 404 })
  return NextResponse.json({ ...row, razborHtml: undefined, has_razbor: !!row.razborHtml })
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  if (!vmAuthorized(req.headers.get("authorization"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 })
  const { token } = await params
  const row = await findFit(token)
  if (!row) return NextResponse.json({ error: "not_found" }, { status: 404 })
  const body = (await req.json().catch(() => null)) as { stage?: unknown; note?: unknown; razbor_html?: unknown } | null
  if (!body) return NextResponse.json({ error: "bad request" }, { status: 400 })
  const now = new Date()
  const set: Partial<typeof personFit.$inferInsert> = { updatedAt: now }
  if (body.stage !== undefined) {
    const stage = String(body.stage)
    if (!STAGE_KEYS.includes(stage)) return NextResponse.json({ error: `stage must be one of ${STAGE_KEYS.join(", ")}` }, { status: 400 })
    set.stage = stage
    set.stageAt = now
  }
  if (body.note !== undefined) set.note = String(body.note ?? "").slice(0, 1000) || null
  if (body.razbor_html !== undefined) {
    const html = String(body.razbor_html ?? "")
    if (html.length > 2_000_000) return NextResponse.json({ error: "too large" }, { status: 413 })
    set.razborHtml = html || null
  }
  if ((set.stage ?? row.stage) === "ready" && !(set.razborHtml ?? row.razborHtml)) {
    return NextResponse.json({ error: "upload razbor_html before stage ready" }, { status: 400 })
  }
  const [saved] = await db.update(personFit).set(set).where(eq(personFit.token, token)).returning()
  return NextResponse.json({ token, stage: saved.stage, note: saved.note, has_razbor: !!saved.razborHtml })
}
