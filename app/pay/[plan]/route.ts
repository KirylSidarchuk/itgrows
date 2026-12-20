import { NextRequest, NextResponse } from "next/server"
import { GEO_PRICES, LADDER, LADDER_LINKS, PRO_PRICES, isLadderStep, type LadderStep } from "@/lib/geo-pricing"
import { GEO_LADDER, geoLineItems, ladderPriceId, normaliseDomain, stripeClient, syncGeoProductText } from "@/lib/geo-business"
import { sendOwner } from "@/lib/telegram"
import { after } from "next/server"
import { aaRecord, assistantFrom } from "@/lib/agent-analytics"
import { identify } from "@/lib/crawler-log"
import { directLocale } from "@/lib/geo-direct"
import { t } from "@/lib/i18n/messages"
import payWelcome from "@/lib/i18n/messages/payWelcome"
import { ipHash } from "@/lib/agent-limits"
import { db } from "@/lib/db"
import { sql } from "drizzle-orm"

// The ladder since 21 Dec 2026 (VOS 204/205, lib/geo-pricing.ts LADDER): what the site sells now.
//   /pay/audit         — AI Visibility Audit, $750 once;
//   /pay/sprint        — 90-Day Sprint, payment 1 of 2, $1,475 (the site's price $2,950);
//   /pay/sprint-2      — 90-Day Sprint, payment 2 of 2, $1,475, sent for day 45;
//   /pay/sprint-3900   — the $3,900 sprint tested on calls only, payment 1 of 2, $1,950 (never linked from a page);
//   /pay/sprint-3900-2 — the same, payment 2 of 2, $1,950;
//   /pay/support       — Support after the sprint, $1,000 a month (3 months minimum, in the contract and /terms).
// Metadata plan "geo_ladder": the webhook tells Kiryl (and makes the audit's sprint credit); no account opens by itself.
// A link opened with utm_source starting "qa-" (our own checks) makes a session but no Telegram message.
//
// Fixed payment links for the AI-visibility plan (before 21 Dec 2026; kept working for clients who have them): the pricing card of "/" (month and 3 months), llms.txt and
// the agent tools, a reply to START or an invoice request (Venture OS: itgrows START → invoice path). Same
// public price as everywhere (lib/geo-pricing.ts):
//   /pay/998  — first month $499 + one-time setup $499, then $499 a month;
//   /pay/1497 — 3 months $1,497, no setup;
//   /pay/2000 — Pro: first month $1,000 + one-time setup $1,000, then $1,000 a month (Kiryl, 26 Nov 2026);
//   /pay/3000 — Pro: 3 months $3,000, no setup.
// Optional ?email= prefills Stripe, ?site= prefills the website field, ?lang= (the page's language: en, de,
// fr, es, ru) sets Checkout's language and the words around it. Metadata plan "geo_direct": the webhook hands
// the paid checkout to lib/geo-direct.ts, which opens the account under the email paid with and turns the
// subscription into the cabinet plan (07.12.2026; before that it only pinged Telegram and the plan was
// switched on by hand). Checkout asks for the website (required field "website") and says, under the pay
// button, what happens after payment (Pro: Kiryl sets it up, lib/geo-direct.ts leaves Pro to him); Stripe then
// sends the buyer to /business/welcome, which says it again for their own account and site
// (lib/i18n/messages/payWelcome.ts).
//
// Robots (08.12.2026). Every open used to create a Stripe Checkout session and ping Telegram "оплата открыта".
// Known robots go to the pricing page, with no session and no message. A visit that only looks like a robot gets one
// page with a "Continue to payment" button that posts back here (POST below): a person clicks once more and pays, a
// crawler does not post forms, and nobody can be sent round in a circle. Kiryl hears of each person once per
// address and link in 30 minutes. Every open, robot or not, is one analytics_events row 'pay_open' (noteOpen).

export const dynamic = "force-dynamic"

type OldPlan = { interval: "month" | "quarter"; setup: boolean; pro: boolean; step?: undefined }
type LadderPlan = { step: LadderStep; pro: false }
const LADDER_PLANS = Object.fromEntries(
  (Object.keys(LADDER_LINKS) as LadderStep[]).map((step) => [step, { step, pro: false } satisfies LadderPlan]),
) as Record<LadderStep, LadderPlan>
const PLANS: Record<string, OldPlan | LadderPlan> = {
  "998": { interval: "month", setup: true, pro: false },
  "1497": { interval: "quarter", setup: false, pro: false },
  "2000": { interval: "month", setup: true, pro: true },
  "3000": { interval: "quarter", setup: false, pro: true },
  ...LADDER_PLANS,
}
type Plan = OldPlan | LadderPlan

// Our own checks of a link (utm_source=qa-…): a real session, no message to Kiryl.
const isQa = (v: Visit) => /^qa-/.test(v.q.get("utm_source") ?? "")

type Visit = { ua: string; q: URLSearchParams; refHost: string; refPath?: string; ip: string }

function visit(req: NextRequest): Visit {
  let refHost = ""
  let refPath = ""
  try {
    const r = new URL(req.headers.get("referer") ?? "")
    refHost = r.hostname
    if (/(^|\.)itgrows\.ai$/.test(refHost)) refPath = r.pathname   // our own page: which article or page sent them
  } catch {}
  return {
    ua: req.headers.get("user-agent") ?? "",
    q: req.nextUrl.searchParams,
    refHost,
    refPath,
    ip: req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "",
  }
}

export async function GET(req: NextRequest, ctx: { params: Promise<{ plan: string }> }) {
  const { plan } = await ctx.params
  const p = (Object.hasOwn(PLANS, plan) ? PLANS[plan] : undefined)
  if (!p) return NextResponse.redirect(new URL("/business", req.url), 302)
  const v = visit(req)
  const robot = robotReason(req, v)
  if (isQa(v)) return openCheckout(plan, p, v, null)
  if (robot === "agent" || robot === "prefetch") {
    after(() => noteOpen(plan, v, robot))
    // A prefetch must not be kept and shown on the click itself: a non-2xx answer makes the browser drop it.
    if (robot === "prefetch") return new NextResponse(null, { status: 503, headers: { "cache-control": "no-store" } })
    return NextResponse.redirect(new URL("/business#geo-pricing", req.url), 302)
  }
  if (robot) {
    after(() => noteOpen(plan, v, robot))
    return continuePage(plan, p, v)
  }
  return openCheckout(plan, p, v, null)
}

// The "Continue to payment" button of continuePage. Known robots are turned away, and so is a POST that a browser
// did not send from our own page: every browser sends Origin on a form POST (and Chromium Sec-Fetch-Site), so a
// script posting here directly, without the page, gets the pricing page and no Stripe session.
export async function POST(req: NextRequest, ctx: { params: Promise<{ plan: string }> }) {
  const { plan } = await ctx.params
  const p = (Object.hasOwn(PLANS, plan) ? PLANS[plan] : undefined)
  if (!p) return NextResponse.redirect(new URL("/business", req.url), 303)
  const v = visit(req)
  let originHost = ""
  try {
    originHost = new URL(req.headers.get("origin") ?? "").hostname
  } catch {}
  const ours = /(^|\.)itgrows\.ai$/i
  const fromOurPage = ours.test(originHost) || req.headers.get("sec-fetch-site") === "same-origin" || (!req.headers.get("origin") && ours.test(v.refHost))
  if (isQa(v)) return openCheckout(plan, p, v, "button")
  if (robotReason(req, v) === "agent" || !fromOurPage) {
    after(() => noteOpen(plan, v, fromOurPage ? "agent" : "post-not-from-page", "button"))
    return NextResponse.redirect(new URL("/business#geo-pricing", req.url), 303)
  }
  return openCheckout(plan, p, v, "button")
}

// Link checkers ask with HEAD: an answer without a Stripe session or a message.
export async function HEAD() {
  return new NextResponse(null, { status: 200, headers: { "cache-control": "no-store" } })
}

async function openCheckout(plan: string, p: Plan, v: Visit, via: "button" | null) {
  if (p.step) return openLadderCheckout(plan, p.step, v, via)
  const { ua, q, refHost } = v
  const email = (q.get("email") ?? "").trim()
  const site = normaliseDomain(q.get("site")) ?? ""
  const lang = directLocale(q.get("lang"))
  const m = t(lang, payWelcome)
  const stripe = stripeClient()
  // The text Stripe shows for the plan is the product's, written when the product was made (22.10.2026, still
  // "weekly check… Month to month" on 07.12.2026): brought to lib/geo-business.ts PRODUCTS, once per instance.
  after(() => syncGeoProductText(stripe))
  // A link an AI agent gave (utm_source=<assistant>, llms.txt and the MCP tools), or a click from an assistant's page:
  // the session carries ai_source, for Agent Analytics (aaRecord below counts the checkout opened).
  const aiSource = assistantFrom(refHost, q.get("utm_source") ?? "") ?? (q.get("utm_medium") === "ai-agent" ? "other" : null)
  const meta = {
    plan: "geo_direct",
    tier: p.pro ? "pro" : "plan",
    link: plan,
    interval: p.interval,
    setup: p.setup ? "1" : "0",
    domain: site,
    lang,
    ...(aiSource ? { ai_source: aiSource } : {}),
  }
  if (aiSource) after(() => aaRecord("itgrows.ai", "checkout", `/pay/${plan}`, { assistant: aiSource, plan, utm_campaign: (q.get("utm_campaign") ?? "").slice(0, 40) }))
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    line_items: await geoLineItems(stripe, p.pro ? PRO_PRICES : GEO_PRICES, p.interval!, p.setup!),
    ...(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ? { customer_email: email } : {}),
    billing_address_collection: "required",
    tax_id_collection: { enabled: true },
    allow_promotion_codes: true,
    locale: lang,
    custom_fields: [
      {
        key: "website",
        label: { type: "custom", custom: m.websiteLabel },
        type: "text",
        optional: false,
        text: { minimum_length: 4, maximum_length: 200, ...(site ? { default_value: site } : {}) },
      },
    ],
    custom_text: { submit: { message: p.pro ? m.checkoutNotePro : m.checkoutNote } },
    success_url: `https://www.itgrows.ai/business/welcome?cs={CHECKOUT_SESSION_ID}&lang=${lang}`,
    cancel_url: lang === "en" ? "https://www.itgrows.ai/#geo-pricing" : `https://www.itgrows.ai/${lang}#geo-pricing`,
    metadata: meta,
    subscription_data: { metadata: meta, description: `AI visibility${p.pro ? " Pro" : ""}${site ? ` for ${site}` : ""}` },
  })
  const from = refHost && !/(^|\.)itgrows\.ai$/i.test(refHost) ? `, с ${refHost}` : refHost ? "" : ", прямой заход (ссылка из письма или сообщения)"
  const opened = `🛒 Открыта оплата GEO по ссылке /pay/${plan}${site ? ` — ${site}` : ""}${email ? ` — ${email}` : ""}${aiSource ? ` — от ИИ (${aiSource})` : ` — ${q.get("utm_source") ? `метка ${(q.get("utm_source") ?? "").slice(0, 30)}` : "без метки"}${from}`}${via ? " — нажал «Перейти к оплате» (ссылка была похожа на робота)" : ""}, UA: ${ua.slice(0, 120)}`
  after(async () => {
    if (await noteOpen(plan, v, null, via)) await sendOwner(opened)
  })
  return NextResponse.redirect(session.url!, 303)
}

// Why a request is not, or may not be, a person who might pay; null for a person. Each rule comes from a real visit:
//   agent: no agent string, a known crawler (lib/crawler-log.ts identify), a link-preview fetcher or HTTP library, or a
//     robot word in the agent string (07.12.2026, MJ12bot; "bot" not inside "CUBOT", a phone maker whose in-app
//     browsers name it). These go to the pricing page;
//   prefetch: the browser fetching ahead of a click (Sec-Purpose / Purpose), nobody is there yet;
//   own-page-untagged: "from" itgrows.ai without utm_source, though every link to /pay on the site carries one
//     (app/business/PricingPlans.tsx, utm_source=site-pricing). 08.12.2026, 16:26 UTC: /pay/1497 four times in one
//     minute from a ChromeOS agent string (CrOS 14541.0.0, Chrome/152), not one page view on the site, and a gibberish
//     Reddit beta request in the same second. A person can look the same: privacy extensions (ClearURLs and others)
//     strip utm_* from the link, so this gets the button page, not the pricing page;
//   no-fetch-metadata: says it is a Chromium browser ("Chrome/": Chrome, Edge, Opera, Samsung) but sent no
//     Sec-Fetch-Mode, which every one of them has sent on https navigations since Chrome 76 (2019), tagged link or not:
//     most likely a script wearing Chrome's agent string (the tagged links are public: the home page, llms.txt, the
//     agent tools). Also the button page: if a real browser ever lands here, it costs one click, not a loop.
//   agent (quoted): the agent string itself starts with a quote mark ("Mozilla/5.0 …), a script that pasted it from a
//     config file with the quotes; no browser sends that. 10–11.12.2026: five Telegram notes for /pay/998 and /pay/1497,
//     each time a new address, no page view, no payment;
//   old-ios: iPhone OS 13_2_3 with Version/13.0.3 (iOS of 2019), the stock agent string of link scanners; 10–11.12.2026
//     six opens, new address each time, no page view, no payment. A person on such a phone gets the button page.
function robotReason(req: NextRequest, v: Visit): string | null {
  const { ua, q, refHost } = v
  if (
    !ua ||
    identify(ua) ||
    /(?<!cu)bot|crawl|spider|slurp|preview|scanner|python|curl|wget|headless|httpclient|okhttp|go-http|facebookexternalhit|whatsapp|axios|node-fetch|undici|aiohttp|httpx|libwww|java\//i.test(ua)
  )
    return "agent"
  if (/^\s*["']/.test(ua)) return "agent"
  const purpose = `${req.headers.get("sec-purpose") ?? ""} ${req.headers.get("purpose") ?? ""} ${req.headers.get("x-purpose") ?? ""}`
  if (/prefetch|prerender|preview/i.test(purpose)) return "prefetch"
  if (/Chrome\/\d/.test(ua) && !req.headers.get("sec-fetch-mode")) return "no-fetch-metadata"
  if (/iPhone OS 13_2_3 /.test(ua) && /Version\/13\.0\.3 /.test(ua)) return "old-ios"
  if (!q.get("utm_source") && /(^|\.)itgrows\.ai$/i.test(refHost)) return "own-page-untagged"
  return null
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!)

// One button that posts the same link back here (POST), in the page's language, with what happens after payment.
function continuePage(plan: string, p: Plan, v: Visit) {
  const lang = directLocale(v.q.get("lang"))
  const m = t(lang, payWelcome)
  const query = new URLSearchParams(v.q).toString()
  const action = `/pay/${plan}${query ? `?${query}` : ""}`
  const html = `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow">
<title>${esc(m.continueTitle)} · ItGrows</title>
<style>body{margin:0;background:#faf9f7;color:#1b1916;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}main{max-width:36rem;margin:0 auto;padding:3rem 1rem}.logo{font-weight:800;font-size:1.1rem;color:inherit;text-decoration:none}.logo span{color:#7c3aed}.card{margin-top:2rem;background:#fff;border:1px solid #e2e8f0;border-radius:1rem;padding:1.75rem}h1{margin:0;font-size:1.5rem}p{color:#475569;line-height:1.55}button{margin-top:.5rem;border:0;border-radius:.75rem;background:#6d28d9;color:#fff;font-weight:600;font-size:1rem;padding:.85rem 1.25rem;cursor:pointer}button:hover{background:#5b21b6}</style>
</head><body><main><a class="logo" href="/">ItGrows<span>.ai</span></a><div class="card">
<h1>${esc(m.continueTitle)}</h1>
<p>${esc(p.step ? ladderNote(m, p.step) : p.pro ? m.checkoutNotePro : m.checkoutNote)}</p>
<form method="post" action="${esc(action)}"><button type="submit">${esc(m.continueButton)}</button></form>
</div></main></body></html>`
  return new NextResponse(html, { status: 200, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex, nofollow" } })
}

type Row = Record<string, unknown>
const rows = (r: unknown): Row[] => (Array.isArray(r) ? (r as Row[]) : ((r as { rows?: Row[] }).rows ?? []))

// Every open is one analytics_events row 'pay_open' (the address only as the salted hash of lib/agent-limits.ts):
// Vercel keeps no request log, so this is the only record of who opened a payment link and why a robot was held.
// Says whether Kiryl should hear about it: only the first person's open from that address for that link in 30
// minutes (written first, then the earliest row decides, so opens at the same moment send one message, not
// several). A database hiccup still lets the message through.
async function noteOpen(plan: string, v: Visit, robot: string | null, via: string | null = null): Promise<boolean> {
  const h = ipHash(v.ip)
  try {
    const props = {
      plan,
      ip: h,
      ...(robot ? { robot } : {}),
      ...(via ? { via } : {}),
      utm: (v.q.get("utm_source") ?? "").slice(0, 40),
      ...(v.q.get("utm_medium") ? { utm_medium: (v.q.get("utm_medium") ?? "").slice(0, 40) } : {}),
      ...(v.q.get("utm_content") ? { utm_content: (v.q.get("utm_content") ?? "").slice(0, 120) } : {}),
      ...(v.refPath ? { ref_path: v.refPath.slice(0, 200) } : {}),
      ref: v.refHost.slice(0, 80),
      ua: v.ua.slice(0, 160),
    }
    const mine = rows(await db.execute(sql`INSERT INTO analytics_events (event, path, props) VALUES ('pay_open', ${`/pay/${plan}`}, ${JSON.stringify(props)}::jsonb) RETURNING id`))[0]?.id
    if (robot) return false
    // A link scanner opens every payment link in a message at once (16.12.2026: /pay/1497 and /pay/998 from one
    // address 0.09 s apart, a plain desktop Chrome agent, nothing else from that address). A person opens one link
    // and reads the page. So wait a moment, and if the same address opened another plan within 3 seconds of this
    // open, mark this row a scanner and stay quiet. Not for the click on the robot page (via): that is a person.
    if (!via && mine) {
      await new Promise((r) => setTimeout(r, 4000))
      const twin = rows(
        await db.execute(sql`
          SELECT o.id FROM analytics_events o, analytics_events m
          WHERE m.id = ${mine} AND o.event = 'pay_open' AND o.props->>'ip' = ${h} AND o.props->>'plan' <> ${plan}
            AND o.props->>'via' IS NULL AND abs(extract(epoch FROM o.created_at - m.created_at)) <= 3
          LIMIT 1`),
      )[0]?.id
      if (twin) {
        await db.execute(sql`UPDATE analytics_events SET props = props || '{"robot":"scanner"}'::jsonb WHERE id = ${mine}`)
        return false
      }
    }
    const first = rows(
      await db.execute(sql`
        SELECT id FROM analytics_events
        WHERE event = 'pay_open' AND props->>'ip' = ${h} AND props->>'plan' = ${plan} AND props->>'robot' IS NULL
          AND created_at > now() - interval '30 minutes'
        ORDER BY created_at, id LIMIT 1`),
    )[0]?.id
    return !first || String(first) === String(mine)
  } catch (e) {
    console.warn("[pay] note open:", e instanceof Error ? e.message : e)
    return !robot
  }
}

// ── The ladder's Checkout (lib/geo-pricing.ts LADDER) ───────────────────────────────────────────────────────────────

type PayWelcome = (typeof payWelcome)["en"]

function ladderNote(m: PayWelcome, step: LadderStep): string {
  if (step === "audit") return m.ladderNoteAudit
  if (step === "support") return m.ladderNoteSupport
  return LADDER_LINKS[step].part === 2 ? m.ladderNoteSprint2 : m.ladderNoteSprint1
}

async function openLadderCheckout(plan: string, step: LadderStep, v: Visit, via: "button" | null) {
  const { ua, q, refHost } = v
  const email = (q.get("email") ?? "").trim()
  const site = normaliseDomain(q.get("site")) ?? ""
  const lang = directLocale(q.get("lang"))
  const m = t(lang, payWelcome)
  const stripe = stripeClient()
  const link = LADDER_LINKS[step]
  const aiSource = assistantFrom(refHost, q.get("utm_source") ?? "") ?? (q.get("utm_medium") === "ai-agent" ? "other" : null)
  const meta = {
    plan: GEO_LADDER,
    step,
    link: plan,
    domain: site,
    lang,
    ...(link.part ? { part: String(link.part) } : {}),
    ...(aiSource ? { ai_source: aiSource } : {}),
  }
  if (aiSource) after(() => aaRecord("itgrows.ai", "checkout", `/pay/${plan}`, { assistant: aiSource, plan, utm_campaign: (q.get("utm_campaign") ?? "").slice(0, 40) }))
  const what = step === "audit" ? "AI Visibility Audit" : step === "support" ? "Support" : `90-Day Sprint, payment ${link.part} of 2`
  const session = await stripe.checkout.sessions.create({
    mode: link.recurring ? "subscription" : "payment",
    line_items: [{ price: await ladderPriceId(stripe, step), quantity: 1 }],
    ...(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ? { customer_email: email } : {}),
    billing_address_collection: "required",
    tax_id_collection: { enabled: true },
    allow_promotion_codes: true,
    locale: lang,
    custom_fields: [
      {
        key: "website",
        label: { type: "custom", custom: m.websiteLabel },
        type: "text",
        optional: false,
        text: { minimum_length: 4, maximum_length: 200, ...(site ? { default_value: site } : {}) },
      },
    ],
    custom_text: { submit: { message: ladderNote(m, step) } },
    success_url: `https://www.itgrows.ai/business/welcome?cs={CHECKOUT_SESSION_ID}&lang=${lang}`,
    cancel_url: lang === "en" ? "https://www.itgrows.ai/#geo-pricing" : `https://www.itgrows.ai/${lang}#geo-pricing`,
    metadata: meta,
    ...(link.recurring
      ? { subscription_data: { metadata: meta, description: `ItGrows ${what}${site ? ` for ${site}` : ""}` } }
      : {
          customer_creation: "always" as const,
          invoice_creation: { enabled: true, invoice_data: { description: `ItGrows ${what}${site ? ` for ${site}` : ""}`, metadata: meta } },
          payment_intent_data: { metadata: meta, description: `ItGrows ${what}${site ? ` for ${site}` : ""}` },
        }),
  })
  const from = refHost && !/(^|\.)itgrows\.ai$/i.test(refHost) ? `, с ${refHost}` : refHost ? "" : ", прямой заход (ссылка из письма или сообщения)"
  const price = `$${(link.cents / 100).toLocaleString("en-US")}`
  const opened = `🛒 Открыта оплата itgrows /pay/${plan} (${what}, ${price})${site ? ` — ${site}` : ""}${email ? ` — ${email}` : ""}${aiSource ? ` — от ИИ (${aiSource})` : ` — ${q.get("utm_source") ? `метка ${(q.get("utm_source") ?? "").slice(0, 30)}` : "без метки"}${from}`}${via ? " — нажал «Перейти к оплате» (ссылка была похожа на робота)" : ""}, UA: ${ua.slice(0, 120)}`
  const qa = isQa(v)
  after(async () => {
    if ((await noteOpen(plan, v, qa ? "qa" : null, via)) && !qa) await sendOwner(opened)
  })
  return NextResponse.redirect(session.url!, 303)
}

void LADDER
