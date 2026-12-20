import { NextRequest } from "next/server"
import { ANKETA_HTML } from "@/lib/person-fit/anketa-html"
import { findFit, publicState } from "@/lib/person-fit/db"

// The questionnaire behind a secret link (lib/person-fit/db.ts). One self-contained HTML page: before
// sending it saves answers as the person types; after sending the same page shows the analysis steps.

export const dynamic = "force-dynamic"

const HEADERS = {
  "Content-Type": "text/html; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex, nofollow",
  "Referrer-Policy": "no-referrer",
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const row = await findFit(token)
  if (!row) {
    return new Response(
      '<!DOCTYPE html><html lang="ru"><meta charset="utf-8"><meta name="robots" content="noindex"><title>Ссылка не найдена</title><body style="font:16px sans-serif;padding:40px">Ссылка не найдена. Проверьте её или попросите новую у Кирилла.</body></html>',
      { status: 404, headers: HEADERS },
    )
  }
  const state = { ...publicState(row), answers: row.answers ?? {} }
  // "<" escaped so nothing in the answers can close the script tag.
  const inject = `<script>window.FIT=${JSON.stringify(state).replace(/</g, "\\u003c")};</script>`
  return new Response(ANKETA_HTML.replace("</head>", `${inject}\n</head>`), { headers: HEADERS })
}
