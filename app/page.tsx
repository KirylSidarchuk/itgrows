import type { Metadata } from "next"
import Link from "next/link"
import AuditForm from "./business/AuditForm"
import Image from "next/image"
import ContactForm from "./business/ContactForm"
import { callUrl } from "@/lib/booking"
import Cases from "./_home/Cases"
import HashForward from "./_home/HashForward"
import ProductHuntBanner from "./_home/ProductHuntBanner"
import PaidBanner from "./_home/PaidBanner"
import SignIn from "./_home/SignIn"
import SiteFooter from "./_home/SiteFooter"
import { ORGANIZATION } from "@/lib/entity"
import { noteCrawler } from "@/lib/crawler-log"
import { geoIncluded } from "./business/GeoSections"
import PricingPlans from "./business/PricingPlans"
import { LADDER, SAMPLE_PATH, ladderLabels, LADDER_PAY } from "@/lib/geo-pricing"
import { visitorPrice } from "@/lib/geo-price-server"
import PriceScope from "@/components/geo/PriceScope"
import LanguageSwitcher from "@/components/i18n/LanguageSwitcher"
import TrackedAnchor from "@/components/geo/TrackedAnchor"
import LocaleProvider from "@/components/i18n/LocaleProvider"
import { getLocale } from "@/lib/i18n/server"
import { t } from "@/lib/i18n/messages"
import { localizedMetadata } from "@/lib/i18n/metadata"
import { MAIN_BUTTON } from "@/components/geo/motion"
import AiLogos from "@/components/geo/AiLogos"
import AnswerExample from "./_home/AnswerExample"
import HeaderCta from "@/components/geo/HeaderCta"
import homeV2 from "@/lib/i18n/messages/homeV2"
import { absoluteUrl, localePath } from "@/lib/i18n/paths"
import { formatNumber } from "@/lib/i18n/format"
import { rich } from "@/lib/i18n/rich"
import homeMessages from "@/lib/i18n/messages/home"
import growthGuarantee from "@/lib/i18n/messages/growthGuarantee"

// The front door says what ItGrows is first: AI visibility for companies. The LinkedIn/X product
// lives at /personal, one click away from here and from the sign-in menu. Since 22 Oct 2026 this is
// also the AI-visibility page: /business redirects here (next.config.ts), so its contact form (#apply)
// and its questions live on this page.
// Every string is in lib/i18n/messages/home.ts, in five languages; the plan's prices are this visitor's
// (the price test, lib/geo-pricing.ts: lib/geo-price-server.ts visitorPrice).
// Since 30 Oct 2026 the page's headline promise is the growth guarantee (growthGuarantee.ts,
// /terms#growth-guarantee). No other guarantee word, no invented numbers or cases, no client results
// (removed by the owner 30 Oct). Order: hero with the guarantee, why (what is being lost),
// how, versus, pricing, questions, then the contact form with the guarantee as the closing call.
// The guarantee's line keeps its "*" and nothing under it; its footnote (the condition and the link to
// /terms#growth-guarantee) is the last line of the page, in SiteFooter.
// Since 30 Oct 2026 the page moves a little (owner's request): cards lift on hover and keyboard focus,
// buttons shine (components/geo/motion.ts), and the blocks below the hero fade in as they scroll into
// view ("reveal", app/_home/ScrollReveal.tsx). The server HTML shows everything; the hero, the nav and
// the footer never carry "reveal".

const BASE = "https://www.itgrows.ai"

// The page is rendered per request: /de, /fr, /es and /ru are this same page, told apart by the
// language middleware.ts puts on the request (lib/i18n). What used to be cached for an hour with the
// page (the guides) is cached on its own (components/geo/guide-data.ts).

// A visitor's price (the price test, lib/geo-pricing.ts): never cached, whatever else this page does.
export const dynamic = "force-dynamic"

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale()
  const m = t(locale, homeMessages)
  const share = { title: m.ogTitle, description: m.ogDescription }
  return localizedMetadata(locale, "/", { title: m.metaTitle, description: m.metaDescription, openGraph: share, twitter: share })
}

// The LinkedIn/X product's prices (its own pricing lives on /personal).

// The Service JSON-LD offers the free report and the plan at the same price as the page around it
// (visitorPrice), in USD: month to month (and its one-time setup, an activation fee), 3 months upfront and
// a year. schema.org wants the amount as a plain number ("499.00"); the period a recurring price pays
// for is its referenceQuantity (UN/CEFACT MON = month, ANN = year).
const amount = (cents: number) => (cents / 100).toFixed(2)

const FOUNDER_LINKEDIN = "https://www.linkedin.com/in/kiryl-sidarchuk/"

export default async function Home() {
  const locale = await getLocale()
  const m = t(locale, homeMessages)
  const g = t(locale, growthGuarantee)
  const v = t(locale, homeV2)
  void noteCrawler(localePath(locale, "/"))
  // The ladder since 21 Dec 2026 (VOS 204/205, lib/geo-pricing.ts LADDER): the same for every visitor.
  const L = ladderLabels(locale)
  const FAQ = m.faq({ sample: localePath(locale, SAMPLE_PATH), ...L })
  // 09.12.2026 rebuild (7_funnel.md part 4): six questions on the page, in this order; every question stays in the
  // FAQPage data (these six first, then the rest of the full list) and on /pricing.
  const FAQ_TOP: { q: string; a: string; source?: string }[] = [
    { q: FAQ[1].q, a: FAQ[1].a + m.faqNoBuy },
    { q: m.faqLegitQ, a: m.faqLegitA },
    { q: m.faqFastQ, a: m.faqFastA },
    { q: m.faqCostQ, a: m.faqCostA(L.audit, L.sprint, L.support) },
    { q: m.faqWorkQ, a: `${m.faqWorkPre} ${g.line} ${m.faqWorkPost}` },
    { q: m.faqClaimQ, a: m.faqClaimA },
  ]
  // 09.12.2026 copy and design pass: the page shows four (homeV2.faq); the FAQPage data keeps every question.
  const FAQ_ALL = [...v.faq, ...FAQ_TOP.map(({ q, a }) => ({ q, a })), ...FAQ.filter((f) => !FAQ_TOP.some((x) => x.q === f.q))].filter(
    (f, i, all) => all.findIndex((x) => x.q === f.q) === i
  )
  const home = absoluteUrl(locale, "/")
  const pricingUrl = absoluteUrl(locale, "/#geo-pricing")
  const recurring = (name: string, cents: number, value: number, unitCode: "MON" | "ANN") => ({
    "@type": "Offer",
    name,
    price: amount(cents),
    priceCurrency: "USD",
    url: pricingUrl,
    priceSpecification: {
      "@type": "UnitPriceSpecification",
      price: amount(cents),
      priceCurrency: "USD",
      priceComponentType: "https://schema.org/Subscription",
      referenceQuantity: { "@type": "QuantitativeValue", value, unitCode },
    },
  })
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      { ...ORGANIZATION, description: m.orgDescription },
      { "@type": "WebSite", "@id": `${BASE}/#website`, url: `${BASE}/`, name: "ItGrows", publisher: { "@id": ORGANIZATION["@id"] } },
      {
        "@type": "WebApplication",
        name: m.appName,
        url: home,
        inLanguage: locale,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        description: m.appDescription,
        provider: { "@id": ORGANIZATION["@id"] },
      },
      {
        "@type": "Service",
        name: m.serviceName,
        serviceType: m.serviceType,
        inLanguage: locale,
        description: m.serviceDescription,
        provider: { "@id": ORGANIZATION["@id"] },
        offers: [
          { "@type": "Offer", name: m.offerReport, price: "0", priceCurrency: "USD", url: pricingUrl },
          { "@type": "Offer", name: m.offerAudit, price: amount(LADDER.audit.cents), priceCurrency: "USD", url: pricingUrl },
          { "@type": "Offer", name: m.offerSprint, price: amount(LADDER.sprint.cents), priceCurrency: "USD", url: pricingUrl },
          recurring(m.offerSupport, LADDER.support.cents, 1, "MON"),
        ],
      },
      {
        "@type": "FAQPage",
        inLanguage: locale,
        mainEntity: FAQ_ALL.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
      },
    ],
  }

  // 09.12.2026 copy and design pass (8_copy_design.md): one design for every block. Container 1040, text column 640,
  // sections 96px apart on a computer and 56px on a phone, white cards with a thin border and no shadow, one violet
  // accent, one main button (MAIN_BUTTON, always to the check). No scroll reveal: a fast scroller saw empty blocks.
  const section = "px-4 sm:px-6 py-14 sm:py-24 scroll-mt-16"
  const h2 = "text-[28px] leading-[34px] sm:text-4xl sm:leading-[44px] font-extrabold tracking-tight text-center"
  // 21.12.2026 (VOS 204/205): the main button pays for the audit, the second books a call; the check stays on the first screen.
  const auditHref = `${LADDER_PAY.audit}?utm_source=site-home&lang=${locale}`
  const mainCta = (
    <p className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3 text-center">
      <a href={auditHref} className={MAIN_BUTTON}>{v.ctaAudit(L.audit)}</a>
      <a href={callUrl("home-cta")} target="_blank" rel="noopener" className="inline-block rounded-xl border border-black/15 bg-white px-6 py-3.5 text-base font-bold hover:bg-black/5">
        {v.ctaCall}
      </a>
    </p>
  )
  // Under "How the sprint works" the next step is the sprint: talk first, or look at the prices. The audit's button is above, under the results.
  const callCta = (
    <p className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3 text-center">
      <a href={callUrl("home-steps")} target="_blank" rel="noopener" className={MAIN_BUTTON}>{v.ctaCall}</a>
      <a href="#geo-pricing" className="inline-block rounded-xl border border-black/15 bg-white px-6 py-3.5 text-base font-bold hover:bg-black/5">
        {v.ctaPrices}
      </a>
    </p>
  )
  return (
    <LocaleProvider locale={locale}>
      <PriceScope>
      <div className="min-h-screen text-[#1b1916] scroll-smooth" style={{ backgroundColor: "#f3f2f1", fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
        <HashForward />
        <PaidBanner />
        <ProductHuntBanner en={locale === "en"} />

        <nav className="group/nav border-b border-black/10 px-4 sm:px-6 py-3 sticky top-0 z-40" style={{ backgroundColor: "#f3f2f1" }}>
          <div className="max-w-[1040px] mx-auto flex items-center justify-between gap-4 h-10">
            <Link href={localePath(locale, "/")} className="flex items-center gap-2 text-lg font-bold text-[#1b1916] shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.jpg" className="h-8 w-8 rounded-lg" alt="ItGrows" />
              <span className="max-sm:group-has-[[data-past]]/nav:hidden">ItGrows</span>
            </Link>
            <div className="flex items-center gap-3 sm:gap-6 text-sm text-slate-600 font-medium">
              <a href="#geo-how" className="hidden md:inline whitespace-nowrap hover:text-[#1b1916]">{m.navHow}</a>
              <a href="#geo-pricing" className="hidden md:inline whitespace-nowrap hover:text-[#1b1916]">{m.navPricing}</a>
              {/* On a phone the language switcher sits in the footer (SiteFooter langSwitch). */}
              <div className="hidden sm:block">
                <LanguageSwitcher />
              </div>
              <div className="max-[380px]:group-has-[[data-past]]/nav:hidden">
                <SignIn />
              </div>
              <HeaderCta href="#geo-check" label={v.cta} />
            </div>
          </div>
        </nav>

        {/* Block 1, the first screen: the question, the four tools, a real ChatGPT answer that names someone else (12.12), the check, one line with the price. */}
        <section id="geo-check" className="relative px-4 sm:px-6 pt-7 sm:pt-14 pb-12 sm:pb-16 scroll-mt-16 bg-gradient-to-b from-violet-50/70 to-transparent">
          <div className="max-w-[640px] mx-auto text-center">
            <h1 className="text-[30px] leading-[36px] sm:text-[52px] sm:leading-[60px] font-extrabold tracking-tight">
              {rich(v.h1, {
                g: (c) => <span className="text-violet-700">{c}</span>,
              })}
            </h1>
            <AiLogos className="mt-3 sm:mt-4" />
            <AnswerExample asks={v.exAsks} missing={v.exMissing} note={v.exNote} />
            <AuditForm />
            <p className="mt-4 text-sm sm:text-base leading-6 text-slate-600">{v.sub}</p>
            <p className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm font-semibold">
              <a href={callUrl("home-hero")} target="_blank" rel="noopener" className="text-violet-700 hover:underline">{v.ctaCall} →</a>
              <a href="#geo-pricing" className="text-slate-600 hover:text-violet-700 hover:underline">{v.guaranteeLink}</a>
            </p>
            <p className="mt-3 text-sm">
              <TrackedAnchor href="#geo-results" where="hero-proof" className="font-semibold text-violet-700 hover:underline">
                {v.proof}
              </TrackedAnchor>
            </p>
          </div>
        </section>

        <Cases locale={locale} id="geo-results" cta={mainCta} />

        {/* Block 4, how we work: three words, one line each. The method lives on /business/how-we-measure-ai-visibility. */}
        <section id="geo-how" className={section}>
          <div className="max-w-[1040px] mx-auto">
            <h2 className={h2}>{v.stepsH2}</h2>
            <p className="mt-3 text-center text-base sm:text-lg text-slate-600">{v.stepsSub}</p>
            {/* ChatGPT review 09.12 (decision №93): one numbered process, 01 → 02 → 03, not three loose cards. */}
            <ol className="mt-6 sm:mt-10 grid gap-4 md:grid-cols-4 md:gap-0 md:rounded-2xl md:bg-white md:border md:border-black/10 md:divide-x md:divide-black/10">
              {v.steps.map((s, i) => (
                <li key={s.t} className="rounded-2xl md:rounded-none bg-white md:bg-transparent border md:border-0 border-black/10 p-6 sm:p-7">
                  <p className="text-sm font-extrabold tabular-nums text-violet-600">{`0${i + 1}`}</p>
                  <h3 className="mt-2 text-xl font-bold">{s.t}</h3>
                  <p className="mt-2 text-base leading-6 text-slate-700">{s.d}</p>
                </li>
              ))}
            </ol>
            {callCta}
          </div>
        </section>

        <section id="geo-pricing" className={section} style={{ backgroundColor: "#ebe9e5" }}>
          <PricingPlans compact checkHref="#geo-check" planHref={callUrl("home-pricing")} planLabel={m.talkFirst} included={geoIncluded(locale)} />
        </section>

        <section id="geo-faq" className={section}>
          <div className="max-w-[640px] mx-auto">
            <h2 className={h2}>{v.faqH2}</h2>
            <div className="mt-6 sm:mt-8 space-y-2.5">
              {v.faq.map((f, i) => (
                <details key={f.q} className="bg-white border border-black/10 rounded-2xl overflow-hidden group">
                  <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden px-5 py-4 font-semibold text-base flex items-center justify-between gap-4">
                    <h3>{f.q}</h3>
                    <span className="text-violet-600 text-xl shrink-0 leading-none transition-transform group-open:rotate-45" aria-hidden>+</span>
                  </summary>
                  <p className="px-5 pb-5 text-base leading-6 text-slate-600">
                    {f.a}
                    {i === v.faq.length - 1 && (
                      <>
                        {/* 11.12.2026 (coordinator, ad funnel): no link out to OpenAI's setup help. An ad visitor clicked
                            the call link, then left through that help page two minutes later. The profile is a small part
                            of the job, so the answer says so and offers the call instead. */}
                        <a href={callUrl("home-faq-claim")} target="_blank" rel="noopener" className="mt-3 block text-violet-700 font-semibold hover:underline">
                          {v.faqSource}
                        </a>
                      </>
                    )}
                  </p>
                </details>
              ))}
            </div>
            <p className="mt-5 text-center text-sm">
              <a href={callUrl("home-faq")} target="_blank" rel="noopener" className="text-violet-700 font-semibold hover:underline">{v.faqCall}</a>
            </p>
          </div>
        </section>

        {/* Block 7, the founder (ChatGPT review 09.12, decision №93): a person with a photo and the call as the main
            action; the question form stays one click away. */}
        <section id="apply" className={section} style={{ backgroundColor: "#ebe9e5" }}>
          <div className="max-w-[560px] mx-auto text-center">
            {/* Kiryl 21.12.2026: the name (and the photo) open his LinkedIn profile in a new tab. */}
            <a href={FOUNDER_LINKEDIN} target="_blank" rel="noopener" className="inline-block">
              <Image src="/founder-kiryl-green.jpg" alt={v.askName} width={112} height={112} className="mx-auto h-28 w-28 rounded-full object-cover object-top shadow-sm" />
            </a>
            <p className="mt-3 text-base font-bold">
              <a href={FOUNDER_LINKEDIN} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 hover:text-violet-700 hover:underline">
                {v.askName}
                {/* LinkedIn mark, so the name reads as a link (Kiryl 21.12.2026). */}
                <svg aria-label="LinkedIn" role="img" viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0" fill="#0A66C2">
                  <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z" />
                </svg>
              </a>
            </p>
            <p className="text-sm text-slate-600">{v.askRole}</p>
            <h2 className={`${h2} mt-6`}>{v.askH2}</h2>
            <p className="mt-3 mb-7 text-base sm:text-lg text-slate-600">{v.askLead}</p>
            <a href={callUrl("home-apply")} target="_blank" rel="noopener" className={MAIN_BUTTON}>
              {v.askBook}
            </a>
            <details className="mt-6 text-left group">
              <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden text-center text-sm font-semibold text-violet-700 hover:underline">
                {v.askByEmail}
              </summary>
              <div className="mt-4">
                <ContactForm emailLabel={v.askEmail} questionLabel={v.askQuestion} />
              </div>
            </details>
          </div>
        </section>

        <SiteFooter langSwitch />
      </div>
      </PriceScope>
    </LocaleProvider>
  )
}
