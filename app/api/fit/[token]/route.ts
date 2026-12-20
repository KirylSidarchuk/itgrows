import { NextRequest, NextResponse } from "next/server"
import { eq } from "drizzle-orm"
import { db } from "@/lib/db"
import { cleanAnswers, countFilled, editable, findFit, personFit, publicState } from "@/lib/person-fit/db"
import { notifyOwner } from "@/lib/telegram"

// The questionnaire page's own calls (lib/person-fit/db.ts). The secret link is the only key:
//   GET  → current step for the progress list (no answers)
//   POST {answers, final} → save a draft, or send (stage "submitted"); refused once the analysis has started.

export const dynamic = "force-dynamic"

const NO_STORE = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" }

export async function GET(_req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const row = await findFit(token)
  if (!row) return NextResponse.json({ error: "not_found" }, { status: 404, headers: NO_STORE })
  return NextResponse.json(publicState(row), { headers: NO_STORE })
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const row = await findFit(token)
  if (!row) return NextResponse.json({ error: "ссылка не найдена" }, { status: 404, headers: NO_STORE })
  if (!editable(row.stage)) {
    return NextResponse.json({ error: "разбор уже начался, ответы больше не меняются" }, { status: 409, headers: NO_STORE })
  }
  const text = await req.text()
  if (text.length > 200_000) return NextResponse.json({ error: "слишком длинно" }, { status: 413, headers: NO_STORE })
  let body: { answers?: unknown; final?: unknown }
  try {
    body = JSON.parse(text)
  } catch {
    return NextResponse.json({ error: "bad request" }, { status: 400, headers: NO_STORE })
  }
  const answers = cleanAnswers(body.answers)
  if (!answers) return NextResponse.json({ error: "bad request" }, { status: 400, headers: NO_STORE })

  const now = new Date()
  const final = body.final === true
  const set: Partial<typeof personFit.$inferInsert> = { answers, updatedAt: now }
  if (final) {
    set.submittedAt = now
    if (row.stage === "new") {
      set.stage = "submitted"
      set.stageAt = now
    }
  }
  const [saved] = await db.update(personFit).set(set).where(eq(personFit.token, token)).returning()
  // Test links (label "test:…") go through the whole flow without waking Kiryl in Telegram.
  if (final && !row.label.startsWith("test:")) {
    const again = row.stage === "submitted" ? " (исправленные ответы)" : ""
    notifyOwner(
      `Подбор бизнеса: пришла анкета, ${row.label}${again}, ответов ${countFilled(answers)}. Venture OS заведёт задание на разбор.`,
    )
  }
  if (!saved) return NextResponse.json({ error: "ссылка не найдена" }, { status: 404, headers: NO_STORE })
  return NextResponse.json(publicState(saved), { headers: NO_STORE })
}

