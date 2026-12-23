import { callUrl } from "@/lib/booking"
import type { Metadata } from "next"
import Link from "next/link"
import ToolShell from "../business/_tools/ToolShell"
import Faq, { faqSchema, type QA } from "../business/_tools/Faq"
import PricingPlans from "../business/PricingPlans"
import { geoIncluded } from "../business/GeoSections"
import { ORGANIZATION, OG_GEO } from "@/lib/entity"
import { noteCrawler } from "@/lib/crawler-log"
import { LADDER, SAMPLE_PATH, ladderLabels } from "@/lib/geo-pricing"
import { t } from "@/lib/i18n/messages"
import homeMessages from "@/lib/i18n/messages/home"

// /pricing, in English (26 Nov 2026, ChatGPT visibility plan of 25 Nov: the address answered 404 while the
// nav says "Pricing"; assistants and people guess this address, and a page of its own can be indexed and
// cited, where the anchor /#geo-pricing cannot). The same offer as the pricing block of "/": the cards are
// that block itself (PricingPlans). Since 21 Dec 2026 the offer is the ladder (VOS 204/205, lib/geo-pricing.ts
// LADDER): the audit, the 90-day sprint, support after it; every price from lib/geo-pricing.ts. The result
// guarantee is growthGuarantee.ts word for word, its "*" footnote is the last line of the frame (ToolShell
// guaranteeFootnote). The FAQ reuses the home page's answers on price and scope (home.ts). Not localized:
// /de/pricing and the like go to this address (lib/i18n/middleware.ts, as for every page outside the GEO pages).

const BASE = "https://www.itgrows.ai"
const PATH = "/pricing"
const URL = BASE + PATH

// The price test is off (lib/geo-pricing.ts PRICE_TEST); should it come back, this page shows the visitor's
// price through PricingPlans and must never be cached.
export const dynamic = "force-dynamic"

const TITLE = "Pricing: AI visibility audit and 90-day sprint | ItGrows"
const L = ladderLabels("en")
const PRICE_SENTENCE = `Take an AI Visibility Audit on its own for ${L.audit}, paid once and credited to the sprint if you start it within ${LADDER.audit.creditDays} days. The ${LADDER.sprint.days}-Day Sprint includes the audit and costs ${L.sprint}: ${L.sprintHalf} at the start and ${L.sprintHalf} on day ${LADDER.sprint.secondPaymentDay}. Support after the sprint is ${L.support} a month, ${LADDER.support.minMonths} months minimum.`
const DESCRIPTION = `ItGrows pricing: an AI Visibility Audit for ${L.audit} (240 answers from ChatGPT, Claude, Gemini and Perplexity, who is named instead of you, a 90-day plan), a 90-Day Sprint for ${L.sprint} in two payments, and support after it for ${L.support} a month. Deadlines in the contract and a 90-day result guarantee.`

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: URL },
  openGraph: {
    type: "website",
    siteName: "ItGrows.ai",
    title: "ItGrows pricing: audit, 90-day sprint, support",
    description: PRICE_SENTENCE,
    url: URL,
    locale: "en_US",
    images: [OG_GEO],
  },
  twitter: { card: "summary_large_image", title: "ItGrows pricing: audit, 90-day sprint, support", description: PRICE_SENTENCE, images: [OG_GEO.url] },
}

const card = "rounded-2xl bg-white border border-black/10 p-5 sm:p-7"

// Only what the cards above do not say (23.12.2026, Kiryl: «проверь, что сайт не перегружен текстом»).
const SPRINT_DETAILS = [
  "Your site opened to AI crawlers and set up in Bing and Google",
  "Every article is backed by 3–5 sources. You see it 2 days before it goes live and can edit or stop it",
  "Profiles on the sites AI quotes, and letters to their editors",
  "Blog hosting on your domain: one DNS record from you",
  "The same questions counted on day 0, 45 and 90, so you see what moved",
]
// Said on the page already, or about another product.
const SKIP = ["What does it cost?", "What does the detailed report cost?", "What is ItGrows?", "Who is this for?"]

// The home page's answers on price and scope, in this order, found by their question.
const FROM_HOME = [
  "What does it cost?",
  "What does the detailed report cost?",
  "Will ChatGPT name us?",
  "How fast do we start?",
  "Do you give us a guide to do it ourselves, or do the work?",
  "How will we know it's working?",
]

function faq(): QA[] {
  const home = t("en", homeMessages).faq({ sample: SAMPLE_PATH, ...L })
  const picked = FROM_HOME.filter((q) => !SKIP.includes(q)).map((q) => home.find((f) => f.q === q)).filter((f): f is QA => !!f)
  return [
    {
      q: "What if you miss a deadline?",
      a: "Every task of the sprint and its date are in the contract. If we miss a date, that month of work is on us. Payments are not refunded (itgrows.ai/terms).",
    },
    {
      q: "Can we stop support?",
      a: `Support runs month to month after the first ${LADDER.support.minMonths} months. You stop it with one email; it ends at the end of the month you have paid for.`,
    },
    { q: "Does one sprint cover more than one website?", a: "No: one sprint, one site. A second website is a second sprint, with its own questions and its own count." },
    ...picked,
    // 09.12.2026 rebuild (7_funnel.md part 4): "/" shows 6 questions and links here for the rest, so every other
    // question of the home page is here too (the LinkedIn ones live on /personal).
    ...home.filter((f) => !picked.includes(f) && !SKIP.includes(f.q) && !/LinkedIn/.test(f.q)),
  ]
}

// Offers in USD (schema.org wants the amount as a plain number): month to month and its one-time setup
// (an activation fee), 3 months upfront and a year, as on "/" (app/page.tsx).
const amount = (cents: number) => (cents / 100).toFixed(2)
const recurring = (name: string, cents: number, value: number, unitCode: "MON" | "ANN") => ({
  "@type": "Offer",
  name,
  price: amount(cents),
  priceCurrency: "USD",
  url: URL,
  priceSpecification: {
    "@type": "UnitPriceSpecification",
    price: amount(cents),
    priceCurrency: "USD",
    priceComponentType: "https://schema.org/Subscription",
    referenceQuantity: { "@type": "QuantitativeValue", value, unitCode },
  },
})

export default async function PricingPage() {
  void noteCrawler(PATH)
  const m = t("en", homeMessages)
  const included = geoIncluded("en")
  const items = faq()

  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      { ...ORGANIZATION, description: m.orgDescription },
      {
        "@type": "WebPage",
        "@id": `${URL}#webpage`,
        url: URL,
        name: TITLE,
        description: DESCRIPTION,
        inLanguage: "en",
        isPartOf: { "@id": `${BASE}/#website` },
        about: { "@id": ORGANIZATION["@id"] },
        breadcrumb: { "@id": `${URL}#breadcrumb` },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${URL}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "ItGrows", item: `${BASE}/` },
          { "@type": "ListItem", position: 2, name: "Pricing", item: URL },
        ],
      },
      {
        "@type": "Service",
        name: m.serviceName,
        serviceType: m.serviceType,
        inLanguage: "en",
        description: m.serviceDescription,
        provider: { "@id": ORGANIZATION["@id"] },
        offers: [
          { "@type": "Offer", name: m.offerReport, price: "0", priceCurrency: "USD", url: URL },
          { "@type": "Offer", name: m.offerAudit, price: amount(LADDER.audit.cents), priceCurrency: "USD", url: URL },
          { "@type": "Offer", name: m.offerSprint, price: amount(LADDER.sprint.cents), priceCurrency: "USD", url: URL },
          recurring(m.offerSupport, LADDER.support.cents, 1, "MON"),
        ],
      },
      faqSchema(items),
    ],
  }

  return (
    <ToolShell guaranteeFootnote>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      <main>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-4">
        <nav aria-label="Breadcrumb" className="text-xs text-slate-500">
          <Link href="/" className="hover:text-[#1b1916]">ItGrows</Link> <span aria-hidden>›</span> Pricing
        </nav>
        <section className="mt-3 text-center max-w-3xl mx-auto">
          <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-violet-600">Pricing</p>
          <h1 className="mt-2 text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">The 90-day sprint, with the audit included.</h1>
          <p className="mt-4 text-lg text-slate-700 leading-relaxed">
            We do all the work for {L.sprint}. Need only the diagnosis? The audit alone is {L.audit}.
          </p>
        </section>
      </div>

      <section id="plans" className="px-4 sm:px-6 py-6 scroll-mt-20">
        <PricingPlans checkHref="/#geo-check" planHref={callUrl("pricing-page")} planLabel={m.talkFirst} included={included} />
      </section>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-5">
        <section className={card}>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">What you get in the sprint</h2>
          <ul className="mt-4 space-y-2.5 text-sm sm:text-base">
            {SPRINT_DETAILS.map((x) => (
              <li key={x} className="flex gap-2.5 leading-relaxed">
                <span className="font-bold text-violet-600 shrink-0">✓</span>
                <span>{x}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-slate-500">
            Prices in US dollars, the same for everyone. Card payment on Stripe; the invoice comes from Magiscan Inc., the company that runs ItGrows.
          </p>
        </section>

        <div id="faq" className="scroll-mt-20">
          <Faq items={items} collapsed />
        </div>

        <section className="mt-10 grid sm:grid-cols-3 gap-4">
          <Link href={SAMPLE_PATH} className={`${card} block hover:border-violet-300`}>
            <span className="block font-bold">See a real report →</span>
            <span className="block text-sm text-slate-600 mt-1">What the audit shows, on a real site.</span>
          </Link>
          <Link href="/business/how-we-measure-ai-visibility" className={`${card} block hover:border-violet-300`}>
            <span className="block font-bold">How we measure →</span>
            <span className="block text-sm text-slate-600 mt-1">20 questions, 4 assistants, the same count every time.</span>
          </Link>
          <Link href="/business/geo-for-apps" className={`${card} block hover:border-violet-300`}>
            <span className="block font-bold">GEO for apps →</span>
            <span className="block text-sm text-slate-600 mt-1">The same work on our own apps, with their numbers.</span>
          </Link>
        </section>

        <p className="text-center pt-6">
          <Link href="/#geo-check" className="inline-block rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold px-5 py-3">
            {m.checkMySite}
          </Link>
        </p>
      </div>
      </main>
    </ToolShell>
  )
}
