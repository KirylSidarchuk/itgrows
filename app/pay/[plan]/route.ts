import { NextRequest, NextResponse } from "next/server"
import { GEO_PRICES, PRO_PRICES } from "@/lib/geo-pricing"
import { geoLineItems, normaliseDomain, stripeClient, syncGeoProductText } from "@/lib/geo-business"
import { sendOwner } from "@/lib/telegram"
import { after } from "next/server"
import { aaRecord, assistantFrom } from "@/lib/agent-analytics"
import { identify } from "@/lib/crawler-log"
import { directLocale } from "@/lib/geo-direct"
import { t } from "@/lib/i18n/messages"
import payWelcome from "@/lib/i18n/messages/payWelcome"

// Fixed payment links for the AI-visibility plan: the pricing card of "/" (month and 3 months), llms.txt and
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

export const dynamic = "force-dynamic"

const PLANS = {
  "998": { interval: "month", setup: true, pro: false },
  "1497": { interval: "quarter", setup: false, pro: false },
  "2000": { interval: "month", setup: true, pro: true },
  "3000": { interval: "quarter", setup: false, pro: true },
} as const

export async function GET(req: NextRequest, ctx: { params: Promise<{ plan: string }> }) {
  const { plan } = await ctx.params
  const p = PLANS[plan as keyof typeof PLANS]
  if (!p) return NextResponse.redirect(new URL("/business", req.url), 302)
  // Robots (MJ12bot, Googlebot, assistants' fetchers…) follow these links from the pricing card and llms.txt: each
  // GET used to create a Stripe Checkout session and ping Telegram "оплата открыта" (07.12.2026: MJ12bot opened both).
  // A robot cannot pay, so it gets the pricing page instead, with no session and no message.
  const ua = req.headers.get("user-agent") ?? ""
  if (!ua || identify(ua) || /bot|crawl|spider|slurp|preview|scanner|python|curl|wget|headless|httpclient|okhttp|go-http/i.test(ua))
    return NextResponse.redirect(new URL("/business#geo-pricing", req.url), 302)
  const q = req.nextUrl.searchParams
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
  let refHost = ""
  try {
    refHost = new URL(req.headers.get("referer") ?? "").hostname
  } catch {}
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
    line_items: await geoLineItems(stripe, p.pro ? PRO_PRICES : GEO_PRICES, p.interval, p.setup),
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
  void sendOwner(`🛒 Открыта оплата GEO по ссылке /pay/${plan}${site ? ` — ${site}` : ""}${email ? ` — ${email}` : ""}${aiSource ? ` — от ИИ (${aiSource})` : ` — ${q.get("utm_source") ? `метка ${(q.get("utm_source") ?? "").slice(0, 30)}` : "без метки"}${refHost ? `, с ${refHost}` : ", прямой заход (ссылка из письма или сообщения)"}, UA: ${ua.slice(0, 120)}`}`)
  return NextResponse.redirect(session.url!, 303)
}
