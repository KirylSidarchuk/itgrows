import { NextRequest, NextResponse } from "next/server"
import { findFit } from "@/lib/person-fit/db"

// The finished analysis, written in Venture OS and uploaded only after Kiryl's yes (stage "ready").
// Until then the link goes back to the questionnaire page, which shows the current step.

export const dynamic = "force-dynamic"

export async function GET(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const row = await findFit(token)
  if (!row || row.stage !== "ready" || !row.razborHtml) {
    return NextResponse.redirect(new URL(`/fit/${encodeURIComponent(token)}`, req.nextUrl))
  }
  return new Response(row.razborHtml, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
      "Referrer-Policy": "no-referrer",
    },
  })
}
