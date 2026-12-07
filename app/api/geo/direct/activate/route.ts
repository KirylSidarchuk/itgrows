import { NextRequest, NextResponse, after } from "next/server"
import { vmAuthorized } from "@/lib/geo-check"
import { activateGeoDirectByHand } from "@/lib/geo-direct"
import { sendFirstLaunchMail } from "@/app/api/geo/launch/_mail"

// The hand path of lib/geo-direct.ts: a payment through a fixed link that the webhook left with Kiryl
// (Telegram "Сам не подключил: <reason>"), once the reason is fixed. The VM's API token only.
//   POST {"session": "cs_live_…", "domain": "example.com", "second": true, "free": true}
//   domain: when the Checkout field was unreadable; second: a second payment for the site that is meant (the first
//   refunded, or a second plan wanted); free: nothing was charged (a 100% code) and the plan is meant anyway.
// A checkout whose subscription is already the cabinet plan's (a run cut off after Stripe was changed) is finished.
// Runs the same steps as the webhook (account, the subscription made the cabinet plan's, the customer on
// the account, the site followed and its day-0 report, the plan on), then "What we need from you to start".
// Pro is refused there and stays by hand.

export const dynamic = "force-dynamic"
export const maxDuration = 60

export async function POST(req: NextRequest) {
  if (!vmAuthorized(req.headers.get("authorization"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 })
  const { session, domain, second, free } = (await req.json().catch(() => ({}))) as { session?: string; domain?: string; second?: boolean; free?: boolean }
  if (!session || !/^cs_(live|test)_[A-Za-z0-9]{10,200}$/.test(session)) return NextResponse.json({ error: "session_required" }, { status: 400 })
  const r = await activateGeoDirectByHand(session, domain ?? null, { second: second === true, free: free === true })
  if ("ok" in r && r.ok) {
    const { userId, domain: site } = r
    after(() => sendFirstLaunchMail(userId, site).catch((e) => console.error("[geo/direct/activate] launch email", site, e)))
    return NextResponse.json(r)
  }
  return NextResponse.json(r, { status: 409 })
}
