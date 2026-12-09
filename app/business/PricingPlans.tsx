"use client"

import { useEffect, useRef, useState } from "react"
import { PRO_PRICES, SAMPLE_PATH, YEAR_DISCOUNT, firstPaymentCents, geoPriceLabels, type GeoInterval } from "@/lib/geo-pricing"
import { usePlanPrices, usePriceCardSeen } from "@/components/geo/PriceProvider"
import LocaleLink from "@/components/i18n/LocaleLink"
import { useLocale, useT } from "@/components/i18n/LocaleProvider"
import { splitLocale, type Locale } from "@/lib/i18n/config"
import { formatNumber, formatUsd } from "@/lib/i18n/format"
import { rich } from "@/lib/i18n/rich"
import pricingPlans from "@/lib/i18n/messages/pricingPlans"
import growthGuarantee from "@/lib/i18n/messages/growthGuarantee"
import { GEO_CHECKED_KEY, GEO_HANDOFF_KEY, handOff, readChecked, type CheckedSite } from "@/lib/geo-handoff"
import { LIFT, LIFT_DARK, NUM, SHINE } from "@/components/geo/motion"

// The pricing block of "/": the quick check in one line, then the two offers side by side. What is
// sold, said the same way everywhere: the quick check is free (two answers at once, all five with an account); the detailed report is the
// diagnosis and our plan for the site — computed after the account is created, and the whole of it
// free (one site per account, since 27 Oct 2026); the plan is us doing that work. The plan card names
// the visitor's price (the price test, lib/geo-pricing.ts; PriceProvider has it from the server): at the
// one price "$499 /month" and the one-time setup by the month, "$399 /month" and "$4,788 a year" by the
// year, the 3 months and the year on their buttons. Every number comes from lib/geo-pricing.ts
// (geoPriceLabels, written the page language's way); every string from lib/i18n/messages/pricingPlans.ts.
// The price coming into view counts once per visitor for the test (usePriceCardSeen).
// Since 30 Oct 2026 (owner's decision) the plan card carries the growth guarantee's line with its "*"
// (growthGuarantee.ts) above its buttons; its footnote with the link to the conditions is the last line
// of the page (app/_home/SiteFooter.tsx), not here.
// Since 30 Oct 2026 (owner's request) the two cards lift on hover and keyboard focus, their prices
// grow a little and the buttons shine (components/geo/motion.ts); the cards fade in as they scroll
// into view ("reveal", app/_home/ScrollReveal.tsx).
//
// The plan's buttons are the billing choices themselves: a Month / Year toggle; by the month there are
// two (monthly plus the one-time setup, or 3 months upfront with the setup free), by the year one.
// Each goes to sign-up and on to the plan page with that choice made (?interval=). The page passes
// the link for talking to us first. Sign-up keeps the visitor's language (LocaleLink); the plan page
// in the cabinet has no prefix.
//
// After a quick check in this browser ("/"'s check leaves its shown result in itg_geo_checked, and the
// hand-over for sign-up in itg_geo_handoff: lib/geo-handoff.ts), "Run the check first" becomes the way
// to that site's answers, and the report's button signs up with the site. geo_cta_seen (where:
// "pricing") says the line was on screen, once per page, with the state it was in at that moment.

// A new account lands on the plan page with the choice made; the page asks for the site first.
// 06.12.2026 funnel review: someone ready to buy was sent to sign up and wait for a report. Monthly and 3 months go
// straight to Stripe (/pay/998, /pay/1497: the public price). Yearly keeps the cabinet path (no fixed /pay link for it).
// 07.12.2026 (Kiryl: «непонятно что будет после оплаты»): the links carry the page's language (Checkout and the
// page after it speak it) and the site checked in this browser (Checkout's website field comes filled in); under
// the buttons, one line says what happens after paying (afterPayMonth / afterPayYear). After a /pay payment
// lib/geo-direct.ts opens the account under the email paid with and switches the plan on.
const PAY_LINK: Partial<Record<GeoInterval, string>> = { month: "/pay/998?utm_source=site-pricing", quarter: "/pay/1497?utm_source=site-pricing" }
const startHref = (i: GeoInterval, locale: Locale, site?: string) => {
  const pay = PAY_LINK[i]
  if (pay) return `${pay}&lang=${locale}${site ? `&site=${encodeURIComponent(site)}` : ""}`
  return `/signup?from=ai-check&callbackUrl=${encodeURIComponent(`/business/dashboard/plan?interval=${i}`)}`
}
// The report: the account first, then the site; the cabinet builds the report and shows its open part.
const REPORT_HREF = `/signup?from=ai-check&callbackUrl=${encodeURIComponent("/business/dashboard/visibility")}`
// With a checked site: the same sign-up the check's own button opens, and the cabinet follows the site.
const siteHref = (site: string) =>
  `/signup?from=ai-check&site=${encodeURIComponent(site)}&callbackUrl=${encodeURIComponent(
    `/business/dashboard/visibility?site=${encodeURIComponent(site)}`
  )}`

// The path without its language prefix, so "/" and "/de" count as one page in the funnel; the
// language the page was shown in (prefix or cookie) goes along as its own property.
function send(locale: Locale, event: string, props: Record<string, unknown>) {
  try {
    navigator.sendBeacon(
      "/api/track",
      JSON.stringify({
        event,
        path: splitLocale(window.location.pathname).path,
        props: { ...props, locale },
        anon_id: localStorage.getItem("itg_anon"),
      })
    )
  } catch {
    // Analytics never gets in the way.
  }
}

const track = (locale: Locale, where: string, props?: Record<string, unknown>) => send(locale, "geo_pricing_click", { where, ...props })

function Go({ href, className, onClick, children }: { href: string; className: string; onClick: () => void; children: React.ReactNode }) {
  // 06.12.2026: the founder's calendar (an outside link) opens in a new tab, not through LocaleLink.
  if (href.startsWith("/pay/"))
    return (
      <a href={href} onClick={onClick} className={className}>
        {children}
      </a>
    )
  if (href.startsWith("http"))
    return (
      <a href={href} target="_blank" rel="noopener" onClick={onClick} className={className}>
        {children}
      </a>
    )
  return href.startsWith("#") ? (
    <a href={href} onClick={onClick} className={className}>
      {children}
    </a>
  ) : (
    <LocaleLink href={href} onClick={onClick} className={className}>
      {children}
    </LocaleLink>
  )
}

function Tick({ children, dark }: { children: React.ReactNode; dark?: boolean }) {
  return (
    <li className="flex gap-2.5 leading-relaxed">
      <span className={`font-bold shrink-0 ${dark ? "text-violet-300" : "text-violet-600"}`}>✓</span>
      <span>{children}</span>
    </li>
  )
}

export default function PricingPlans({
  checkHref,
  planHref,
  planLabel,
  included,
  compact = false,
}: {
  /** Where the quick check is on the page: "#geo-check" on "/". */
  checkHref: string
  /** Talking to us before paying: the request form, "#apply" on "/". */
  planHref: string
  planLabel: string
  /** What the plan includes (geoIncluded(locale) from GeoSections). */
  included: readonly string[]
  /** 09.12.2026 rebuild (7_funnel.md part 4): "/" shows one plan card, no report card and no Month / Year toggle,
      Pro in one line with the comparison folded away. /pricing keeps the full block. */
  compact?: boolean
}) {
  const m = useT(pricingPlans)
  const g = useT(growthGuarantee)
  const locale = useLocale()
  const [period, setPeriod] = useState<"month" | "year">("month")

  // Read after mounting (the server has no localStorage), again each time the block comes into view
  // (the check above may have finished since), and when another tab changes it.
  const [checked, setChecked] = useState<CheckedSite | null>(null)
  const lineRef = useRef<HTMLParagraphElement>(null)
  const seen = useRef(false)
  // The price on the plan's card in view, for the price test.
  const priceRef = useRef<HTMLParagraphElement>(null)
  const priceSeen = usePriceCardSeen()
  useEffect(() => {
    const el = priceRef.current
    if (!el || typeof IntersectionObserver === "undefined") return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        priceSeen()
        io.disconnect()
      },
      { threshold: 0.9 }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [priceSeen])
  useEffect(() => {
    const update = () => {
      const c = readChecked()
      setChecked((prev) => (prev?.site === c?.site && prev?.named === c?.named && prev?.of === c?.of ? prev : c))
      return c
    }
    update()
    const onStorage = (e: StorageEvent) => {
      if (e.key === GEO_CHECKED_KEY || e.key === GEO_HANDOFF_KEY || e.key === null) update()
    }
    window.addEventListener("storage", onStorage)
    const el = lineRef.current
    const io =
      el && typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            ([entry]) => {
              if (!entry.isIntersecting) return
              const c = update()
              if (seen.current) return
              seen.current = true
              send(locale, "geo_cta_seen", { where: "pricing", checked: Boolean(c), domain: c?.site, named: c?.named ?? undefined, of: c?.of ?? undefined })
            },
            { threshold: 0.5 }
          )
        : null
    if (el && io) io.observe(el)
    return () => {
      window.removeEventListener("storage", onStorage)
      io?.disconnect()
    }
  }, [locale])

  // Sign-up with the checked site: the hand-over is written for it (with its own count, not one left by
  // an earlier check of another site), so sign-up shows the check's result and the cabinet follows it.
  const onSite = (where: "answers" | "report") => {
    if (!checked) return
    handOff(checked.site, checked.named, checked.of)
    const quick = { domain: checked.site, named: checked.named ?? undefined, of: checked.of ?? undefined }
    track(locale, where, quick)
    if (where === "answers") send(locale, "geo_cta_click", { where: "pricing", ...quick })
  }
  // The card shows five points; the full list (included) stays in the page's structured data and FAQ.
  const points = m.planPoints
  void included
  // The plan's prices, written the language's way ("$499" in English, "499 $" in German), and the
  // yearly discount: "20%" in English, "20 %" in German and French.
  const prices = usePlanPrices()
  const P = geoPriceLabels(locale, prices)
  // Pro: one public price, outside the price test (lib/geo-pricing.ts PRO_PRICES).
  const PRO = geoPriceLabels(locale, PRO_PRICES)
  const yearOff = formatNumber(locale, YEAR_DISCOUNT, { style: "percent", maximumFractionDigits: 0 })
  const start: Record<"month" | "year", { i: GeoInterval; label: string }[]> = {
    month: [
      { i: "month", label: m.startMonthly },
      { i: "quarter", label: m.startQuarter(P.quarter) },
    ],
    year: [{ i: "year", label: m.startYearly(P.year) }],
  }
  const compareTable = (
            <table className="w-full text-sm text-slate-700">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-slate-500">
                  {m.cmpHead.map((h, i) => (
                    <th key={i} scope="col" className={`pb-2 font-bold ${i === 2 ? "text-violet-700" : ""} ${i ? "text-center px-2" : ""}`}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                <tr>
                  <th scope="row" className="py-2 pr-2 text-left font-normal">{m.cmpPrice}</th>
                  <td className="py-2 px-2 text-center font-semibold tabular-nums">
                    {P.month}
                    {m.perMonth}
                    <span className="block text-[11px] font-normal text-slate-500">+ {P.setup} · {m.cmpSetupFree}</span>
                  </td>
                  <td className="py-2 px-2 text-center font-semibold tabular-nums text-violet-700">
                    {PRO.month}
                    {m.perMonth}
                    <span className="block text-[11px] font-normal text-slate-500">+ {PRO.setup} · {m.cmpSetupFree}</span>
                  </td>
                </tr>
                {m.cmpRows.map(([label, business, pro]) => (
                  <tr key={label}>
                    <th scope="row" className="py-2 pr-2 text-left font-normal leading-snug">{label}</th>
                    <td className={`py-2 px-2 text-center ${business === "—" ? "text-slate-400" : ""}`}>{business}</td>
                    <td className={`py-2 px-2 text-center font-semibold ${pro === "✓" ? "text-violet-700" : ""}`}>{pro}</td>
                  </tr>
                ))}
              </tbody>
            </table>
  )
  if (compact) {
    const first = formatUsd(locale, firstPaymentCents(prices, "month"))
    return (
      <div className="max-w-xl mx-auto">
        <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-center">{m.compactTitle}</h2>
        <div className={`reveal group mt-8 rounded-2xl bg-[#1b1916] text-white p-6 sm:p-7 flex flex-col ${LIFT_DARK}`}>
          <h3 className="font-bold text-lg">{m.planTitle}</h3>
          <p ref={priceRef} className="mt-2 flex items-baseline gap-2.5">
            <span className={`text-4xl font-extrabold tabular-nums ${NUM}`}>{P.month}</span>
            <span className="text-white/60 font-semibold">{m.perMonth}</span>
            <span className="text-white/60 text-sm">+ {P.setup}</span>
          </p>
          <p ref={lineRef} className="text-sm text-white/75 mt-2">{m.compactPay(first, P.quarter)}</p>
          <ul className="mt-5 space-y-2.5 text-sm text-white/85">
            {points.map((f) => (
              <Tick key={f} dark>
                {f}
              </Tick>
            ))}
          </ul>
          <p className="mt-5 text-sm text-white/80 leading-relaxed">
            <b className="text-violet-300">{g.label}:</b> {g.line}
          </p>
          <div className="mt-6 space-y-2.5">
            {start.month.map(({ i, label }, n) => (
              <Go
                key={i}
                href={startHref(i, locale, checked?.site)}
                onClick={() => track(locale, "plan", { interval: i })}
                className={`block text-center rounded-xl px-5 py-3 text-sm font-semibold ${
                  n === 0 ? "bg-white text-[#1b1916] hover:bg-violet-50" : "border border-white/25 hover:bg-white/[0.06]"
                } ${SHINE}`}
              >
                {label}
              </Go>
            ))}
            <Go href={planHref} onClick={() => track(locale, "plan_talk")} className="block text-center text-sm font-semibold text-white/75 hover:text-white hover:underline pt-1">
              {m.compactTalk}
            </Go>
          </div>
        </div>
        <div className="mt-4 rounded-2xl bg-white border border-black/10 p-5 sm:p-6">
          <p className="text-sm text-slate-700 leading-relaxed">{m.compactPro(PRO.month, PRO.setup, PRO.quarter)}</p>
          <Go
            href={planHref}
            onClick={() => track(locale, "pro_talk")}
            className="mt-3 inline-block rounded-xl border-2 border-[#1b1916] px-4 py-2 text-sm font-semibold hover:bg-[#1b1916] hover:text-white"
          >
            {m.proCta}
          </Go>
          <details className="group mt-4">
            <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden text-sm font-semibold text-violet-700">
              {m.compare} <span aria-hidden className="inline-block transition-transform group-open:rotate-90">→</span>
            </summary>
            <div className="overflow-x-auto mt-3">{compareTable}</div>
          </details>
        </div>
      </div>
    )
  }
  return (
    <div className="max-w-5xl mx-auto">
      <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-center">{m.h2}</h2>
      <p ref={lineRef} className="mt-3 text-center text-sm text-slate-600 break-words">
        {checked
          ? rich(m.checked, {
              site: () => <strong className="font-semibold text-[#1b1916]">{checked.site}</strong>,
              link: (c) => (
                <LocaleLink href={siteHref(checked.site)} onClick={() => onSite("answers")} className="font-semibold text-violet-700 hover:underline">
                  {c}
                </LocaleLink>
              ),
            })
          : rich(m.notSure, {
              link: (c) => (
                <Go href={checkHref} onClick={() => track(locale, "check")} className="font-semibold text-violet-700 hover:underline">
                  {c}
                </Go>
              ),
            })}
      </p>

      <div className="grid md:grid-cols-2 gap-4 mt-8">
        {/* The detailed report */}
        <div className={`reveal group rounded-2xl bg-white border-2 border-violet-200 p-6 sm:p-7 flex flex-col ${LIFT}`}>
          <h3 className="font-bold text-lg">{m.reportTitle}</h3>
          <p className="mt-2 flex items-baseline gap-3">
            <span className={`text-4xl font-extrabold ${NUM}`}>{m.free}</span>
            <span className="text-sm text-slate-500">{m.withAccount}</span>
          </p>
          <p className="text-sm text-slate-600 mt-2">{m.reportLine}</p>
          <ul className="mt-5 space-y-2.5 text-sm text-slate-700">
            {m.reportPoints.map((f) => (
              <Tick key={f}>{f}</Tick>
            ))}
          </ul>
          <div className="mt-auto pt-7 space-y-3">
            <Go
              href={checked ? siteHref(checked.site) : REPORT_HREF}
              onClick={() => (checked ? onSite("report") : track(locale, "report"))}
              className={`block text-center rounded-xl bg-violet-600 hover:bg-violet-500 text-white px-5 py-3 text-sm font-semibold ${SHINE}`}
            >
              {m.getReport}
            </Go>
            <p className="text-xs text-slate-500 text-center">{m.freeNote}</p>
            <LocaleLink href={SAMPLE_PATH} onClick={() => track(locale, "sample")} className="block text-center text-sm font-semibold text-violet-700 hover:underline">
              {m.seeSample}
            </LocaleLink>
          </div>
        </div>

        {/* The plan */}
        <div className={`reveal group rounded-2xl bg-[#1b1916] text-white p-6 sm:p-7 flex flex-col ${LIFT_DARK}`}>
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-bold text-lg">{m.planTitle}</h3>
            <div role="group" aria-label={m.billingPeriod} className="inline-flex rounded-full bg-white/10 p-1 text-xs font-semibold">
              {(["month", "year"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={period === k}
                  onClick={() => {
                    setPeriod(k)
                    track(locale, "period", { period: k })
                  }}
                  className={`rounded-full px-3 py-1.5 ${period === k ? "bg-white text-[#1b1916]" : "text-white/75 hover:text-white"}`}
                >
                  {k === "month" ? m.month : m.yearOff(yearOff)}
                </button>
              ))}
            </div>
          </div>
          <p ref={priceRef} className="mt-2 flex items-baseline gap-2.5">
            <span className={`text-4xl font-extrabold tabular-nums ${NUM}`}>{period === "month" ? P.month : P.yearPerMonth}</span>
            <span className="text-white/60 font-semibold">{m.perMonth}</span>
          </p>
          <p className="text-sm text-white/70 mt-2">{period === "month" ? m.monthNote(P.setup) : m.yearNote(P.year)}</p>
          <ul className="mt-5 space-y-2.5 text-sm text-white/85">
            {points.map((f) => (
              <Tick key={f} dark>
                {f}
              </Tick>
            ))}
          </ul>
          <p className="mt-4 text-xs text-white/60 leading-relaxed">{m.notIncluded}</p>
          <div className="mt-5 rounded-xl border border-violet-400/40 bg-violet-500/10 p-4">
            <p className="text-[11px] uppercase tracking-[0.15em] font-bold text-violet-300">{g.label}</p>
            <p className="mt-1 font-bold text-white leading-snug">{g.line}</p>
          </div>
          <div className="mt-auto pt-7 space-y-2.5">
            {start[period].map(({ i, label }, n) => (
              <Go
                key={i}
                href={startHref(i, locale, checked?.site)}
                onClick={() => track(locale, "plan", { interval: i })}
                className={`block text-center rounded-xl px-5 py-3 text-sm font-semibold ${
                  n === 0 ? "bg-white text-[#1b1916] hover:bg-violet-50" : "border border-white/25 hover:bg-white/[0.06]"
                } ${SHINE}`}
              >
                {label}
              </Go>
            ))}
            <p className="text-xs text-white/60 leading-relaxed pt-1">{period === "month" ? m.afterPayMonth : m.afterPayYear}</p>
            <Go href={planHref} onClick={() => track(locale, "plan_talk")} className="block text-center text-sm font-semibold text-white/70 hover:text-white hover:underline pt-1">
              {planLabel}
            </Go>
          </div>
        </div>
      </div>

      {/* Pro (Kiryl, 26 Nov 2026): firms where one client is worth $5,000 or more. Sold after a call, so its
          button is the page's way to talk to us. */}
      <div className={`reveal group mt-4 rounded-2xl bg-white border-2 border-[#1b1916] p-6 sm:p-7 ${LIFT}`}>
        <div className="grid md:grid-cols-[1fr_1.6fr] gap-6">
          <div className="flex flex-col">
            <h3 className="font-bold text-lg">{m.proTitle}</h3>
            <p className="text-sm text-slate-600 mt-1">{m.proFor}</p>
            <p className="mt-3 flex items-baseline gap-2.5">
              <span className={`text-4xl font-extrabold tabular-nums ${NUM}`}>{PRO.month}</span>
              <span className="text-slate-500 font-semibold">{m.perMonth}</span>
            </p>
            <p className="text-sm text-slate-600 mt-2">{m.proNote(PRO.setup, PRO.quarter)}</p>
            <div className="mt-auto pt-6">
              <Go
                href={planHref}
                onClick={() => track(locale, "pro_talk")}
                className={`block text-center rounded-xl bg-[#1b1916] hover:bg-black text-white px-5 py-3 text-sm font-semibold ${SHINE}`}
              >
                {m.proCta}
              </Go>
            </div>
          </div>
          {/* Business or Pro, side by side (Kiryl, 26 Nov 2026: "в чем разница планов… ставь таблицу на сайт"). */}
          <div className="overflow-x-auto">
            {compareTable}
          </div>
        </div>
      </div>
    </div>
  )
}
