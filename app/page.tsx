import type { Metadata } from "next"
import Link from "next/link"
import AuditForm from "./business/AuditForm"
import ContactForm from "./business/ContactForm"
import { callUrl } from "@/lib/booking"
import Cases from "./_home/Cases"
import HashForward from "./_home/HashForward"
import PaidBanner from "./_home/PaidBanner"
import ScrollReveal from "./_home/ScrollReveal"
import SignIn from "./_home/SignIn"
import SiteFooter from "./_home/SiteFooter"
import { ORGANIZATION } from "@/lib/entity"
import { noteCrawler } from "@/lib/crawler-log"
import { geoIncluded } from "./business/GeoSections"
import PricingPlans from "./business/PricingPlans"
import { SAMPLE_PATH, YEAR_DISCOUNT, geoPriceLabels } from "@/lib/geo-pricing"
import { visitorPrice } from "@/lib/geo-price-server"
import PriceScope from "@/components/geo/PriceScope"
import LanguageSwitcher from "@/components/i18n/LanguageSwitcher"
import TrackedAnchor from "@/components/geo/TrackedAnchor"
import LocaleProvider from "@/components/i18n/LocaleProvider"
import { getLocale } from "@/lib/i18n/server"
import { t } from "@/lib/i18n/messages"
import { localizedMetadata } from "@/lib/i18n/metadata"
import { LIFT, SHINE } from "@/components/geo/motion"
import { absoluteUrl, localePath } from "@/lib/i18n/paths"
import { formatNumber } from "@/lib/i18n/format"
import { rich } from "@/lib/i18n/rich"
import homeMessages from "@/lib/i18n/messages/home"
import growthGuarantee from "@/lib/i18n/messages/growthGuarantee"
import geoSections from "@/lib/i18n/messages/geoSections"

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

export default async function Home() {
  const locale = await getLocale()
  const m = t(locale, homeMessages)
  const g = t(locale, growthGuarantee)
  void noteCrawler(localePath(locale, "/"))
  // The yearly discount: "20%" in English, "20 %" in German and French.
  const yearOff = formatNumber(locale, YEAR_DISCOUNT, { style: "percent", maximumFractionDigits: 0 })
  const { prices: P } = await visitorPrice()
  const labels = geoPriceLabels(locale, P)
  const FAQ = m.faq({ sample: localePath(locale, SAMPLE_PATH), ...labels, yearOff })
  // 09.12.2026 rebuild (7_funnel.md part 4): six questions on the page, in this order; every question stays in the
  // FAQPage data (these six first, then the rest of the full list) and on /pricing.
  const FAQ_TOP: { q: string; a: string; source?: string }[] = [
    { q: FAQ[1].q, a: FAQ[1].a + m.faqNoBuy },
    { q: m.faqLegitQ, a: m.faqLegitA },
    { q: m.faqFastQ, a: m.faqFastA },
    { q: m.faqCostQ, a: m.faqCostA(labels.month, labels.setup, labels.quarter) },
    { q: m.faqWorkQ, a: `${m.faqWorkPre} ${g.line} ${m.faqWorkPost}` },
    { q: m.faqClaimQ, a: m.faqClaimA, source: "https://help.openai.com/en/articles/20001635-setting-up-your-business-on-chatgpt" },
  ]
  const FAQ_ALL = [...FAQ_TOP.map(({ q, a }) => ({ q, a })), ...FAQ.filter((f) => !FAQ_TOP.some((x) => x.q === f.q))]
  const method = t(locale, geoSections).work.method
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
          recurring(m.offerPlan, P.month.cents, 1, "MON"),
          {
            "@type": "Offer",
            name: m.offerSetup,
            price: amount(P.setup.cents),
            priceCurrency: "USD",
            url: pricingUrl,
            priceSpecification: {
              "@type": "UnitPriceSpecification",
              price: amount(P.setup.cents),
              priceCurrency: "USD",
              priceComponentType: "https://schema.org/ActivationFee",
            },
          },
          recurring(m.offerQuarter, P.quarter.cents, 3, "MON"),
          recurring(m.offerYear(yearOff), P.year.cents, 1, "ANN"),
        ],
      },
      {
        "@type": "FAQPage",
        inLanguage: locale,
        mainEntity: FAQ_ALL.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
      },
    ],
  }

  return (
    <LocaleProvider locale={locale}>
      <PriceScope>
      <div className="min-h-screen text-[#1b1916] scroll-smooth" style={{ backgroundColor: "#f3f2f1", fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
        <HashForward />
        <PaidBanner />
        <ScrollReveal />

        <nav className="border-b border-black/10 px-4 sm:px-6 py-4 sticky top-0 z-40" style={{ backgroundColor: "#f3f2f1" }}>
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
            <Link href={localePath(locale, "/")} className="flex items-center gap-2 text-xl font-bold bg-gradient-to-r from-violet-600 to-cyan-600 bg-clip-text text-transparent shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.jpg" className="h-8 w-8 rounded-lg" alt="ItGrows" />
              <span>ItGrows.ai</span>
            </Link>
            {/* 09.12.2026 rebuild (7_funnel.md part 1): How it works and Pricing only; guides and tools moved to the footer. */}
            <div className="hidden lg:flex items-center gap-4 text-sm text-slate-600 font-medium">
              <a href="#geo-how" className="whitespace-nowrap hover:text-[#1b1916]">{m.navHow}</a>
              <a href="#geo-pricing" className="whitespace-nowrap hover:text-[#1b1916]">{m.navPricing}</a>
            </div>
            <div className="flex items-center gap-3 sm:gap-4">
              {/* On a phone the language switcher sits in the footer (SiteFooter). */}
              <div className="hidden sm:block">
                <LanguageSwitcher />
              </div>
              <SignIn />
              <a href="#geo-check" className={`hidden sm:inline-block whitespace-nowrap rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold px-4 py-2.5 ${SHINE}`}>
                {m.navCheck}
              </a>
              <a href="#geo-check" aria-label={m.navCheck} className="sm:hidden flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600 text-white">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <circle cx="11" cy="11" r="7" />
                  <path d="M20 20l-3.5-3.5" />
                </svg>
              </a>
            </div>
          </div>
        </nav>

        <section id="geo-check" className="relative px-4 sm:px-6 pt-12 sm:pt-16 pb-10 overflow-hidden scroll-mt-20">
          <div className="absolute inset-0 bg-gradient-to-b from-violet-100/60 to-transparent pointer-events-none" />
          <div className="relative max-w-4xl mx-auto text-center">
            {/* 09.12.2026 rebuild (7_funnel.md part 1, Kiryl «сейчас все это надо делать»): the headline is version B of the
                29.11 A/B (A ran 29.11–09.12; the rebuild changes the whole page, so A could no longer be measured alone). One
                plain line with the price, the check, then one line of proof and the guarantee in one line. The call link and the
                Business Hub line left the first screen: the call is under the result and in pricing, Business Hub is question 6. */}
            <h1 className="text-[30px] leading-[1.12] sm:text-5xl md:text-6xl font-extrabold sm:leading-[1.08] tracking-tight">
              {rich(m.h1, {
                g: (c) => <span className="bg-gradient-to-r from-violet-600 via-pink-500 to-cyan-500 bg-clip-text text-transparent">{c}</span>,
              })}
            </h1>
            <p className="max-w-2xl mx-auto mt-4 sm:mt-5 mb-6 sm:mb-8 text-[15px] sm:text-lg text-slate-700 leading-relaxed">
              {m.heroPlain(geoPriceLabels(locale, P).month, geoPriceLabels(locale, P).setup)}
            </p>
            <AuditForm />
            <p className="mt-5 text-sm sm:text-base">
              <TrackedAnchor href="#geo-results" where="hero-proof" className="font-semibold text-violet-700 hover:underline">
                {m.heroProof}
              </TrackedAnchor>
            </p>
            {/* The growth guarantee in one line, with its "*"; the footnote is the last line of the page. */}
            <p className="max-w-2xl mx-auto mt-3 text-xs sm:text-sm text-slate-600 leading-relaxed">
              <b className="text-[#1b1916]">{g.label}:</b> {g.line}
            </p>
          </div>
        </section>

        {/* Real results with names and links (Kiryl, 26 Nov 2026), right under the check. */}
        <Cases locale={locale} id="geo-results" />

        {/* 09.12.2026 rebuild (7_funnel.md part 4): cases, 3 steps, pricing, 6 questions, a person, footer. "What you're
            losing", "Others sell articles", the tools and the guides left the landing page: the market figures stay in the
            FAQPage data below ("What do we lose by waiting?"), guides and tools are footer links (SiteFooter). */}
        <section id="geo-how" className="px-4 sm:px-6 py-14 sm:py-20 scroll-mt-20">
          <div className="max-w-5xl mx-auto">
            <p className="text-[11px] uppercase tracking-[0.15em] font-bold text-violet-600 text-center mb-3">{m.howKicker}</p>
            <h2 className="text-2xl sm:text-4xl font-extrabold mb-8 sm:mb-10 tracking-tight text-center">{m.howH2}</h2>
            <ol className="grid gap-4 md:grid-cols-3">
              {m.howSteps.map((s, i) => (
                <li key={s.t} className={`reveal rounded-2xl bg-white border border-black/10 p-6 ${LIFT}`}>
                  <p className="text-4xl font-extrabold tracking-tighter leading-none bg-gradient-to-r from-violet-600 to-cyan-500 bg-clip-text text-transparent">{i + 1}</p>
                  <h3 className="mt-3 font-bold text-base sm:text-lg leading-snug">{s.t}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{s.d}</p>
                </li>
              ))}
            </ol>
            <details id="how-we-count" className="group mt-6 rounded-2xl border border-slate-200 bg-white/70 scroll-mt-20">
              <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden flex items-center justify-center gap-2 px-5 py-4 text-sm font-semibold text-violet-700">
                {m.howCount}
                <span className="text-lg leading-none transition-transform group-open:rotate-45" aria-hidden>+</span>
              </summary>
              <dl className="px-5 pb-5 grid gap-x-6 gap-y-2.5 sm:grid-cols-2 lg:grid-cols-5 text-sm">
                {method.items.map((x) => (
                  <div key={x.k}>
                    <dt className="text-xs font-bold text-violet-700">{x.k}</dt>
                    <dd className="text-slate-600 leading-relaxed mt-0.5">{x.v}</dd>
                  </div>
                ))}
              </dl>
            </details>
            <p className="mt-8 text-center">
              <a href="#geo-check" className={`inline-block rounded-xl bg-violet-600 hover:bg-violet-500 text-white px-5 py-3 text-sm font-semibold shadow-lg shadow-violet-600/20 ${SHINE}`}>
                {m.navCheck} →
              </a>
            </p>
          </div>
        </section>

        <section id="geo-pricing" className="px-4 sm:px-6 py-14 sm:py-20 scroll-mt-20" style={{ backgroundColor: "#ebe9e5" }}>
          <PricingPlans compact checkHref="#geo-check" planHref={callUrl("home-pricing")} planLabel={m.talkFirst} included={geoIncluded(locale)} />
          {/* The pricing page of its own (English only, 26 Nov 2026): every way to pay (the year too), what is included, questions. */}
          <p className="text-center text-sm mt-4">
            <Link href="/pricing" className="text-violet-700 font-semibold hover:underline">{m.pricingPage}</Link>
          </p>
        </section>

        <section id="geo-faq" className="px-4 sm:px-6 py-14 sm:py-20 scroll-mt-20">
          <div className="max-w-3xl mx-auto">
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-center mb-8">{m.faqTitle}</h2>
            <div className="space-y-2.5">
              {FAQ_TOP.map((f) => (
                <details key={f.q} className={`reveal bg-white border border-black/10 rounded-2xl overflow-hidden group ${LIFT}`}>
                  <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden px-5 py-4 font-semibold text-sm sm:text-base flex items-center justify-between gap-4">
                    <h3>{f.q}</h3>
                    <span className="text-violet-600 text-xl shrink-0 leading-none transition-transform group-open:rotate-45" aria-hidden>+</span>
                  </summary>
                  <p className="px-5 pb-5 text-sm text-slate-600 leading-relaxed">
                    {f.a}
                    {f.source && (
                      <>
                        {" "}
                        <a href={f.source} target="_blank" rel="noopener" className="underline hover:text-[#1b1916]">
                          {m.faqClaimSource}
                        </a>
                      </>
                    )}
                  </p>
                </details>
              ))}
            </div>
            <p className="mt-5 text-center text-sm">
              <Link href="/pricing#faq" className="text-violet-700 font-semibold hover:underline">{m.faqMore}</Link>
            </p>
          </div>
        </section>

        {/* The contact form: any question before paying, under the guarantee, as the page's closing call.
            The id stays "apply": the pricing cards and the crawler result link here. */}
        <section id="apply" className="px-4 sm:px-6 py-14 sm:py-20 scroll-mt-20" style={{ backgroundColor: "#ebe9e5" }}>
          <div className="max-w-xl mx-auto">
            <h2 className="text-2xl sm:text-4xl font-extrabold mb-3 tracking-tight text-center">{m.writeTitle}</h2>
            <p className="text-slate-600 text-center mb-6 text-sm sm:text-base">{m.writeLead}</p>
            <ContactForm />
            {/* A person either way: the founder's calendar, or a plain address for people who would rather write. */}
            <p className="mt-5 text-center text-sm text-slate-600">
              <a href={callUrl("home-apply")} target="_blank" rel="noopener" className="font-semibold text-violet-700 hover:underline">
                {m.applyOr}
              </a>
              <span className="mx-2 text-slate-400">·</span>
              <a href="mailto:ceo@itgrows.ai" className="font-semibold text-violet-700 hover:underline">ceo@itgrows.ai</a>
            </p>
          </div>
        </section>


        <SiteFooter langSwitch />
      </div>
      </PriceScope>
    </LocaleProvider>
  )
}
