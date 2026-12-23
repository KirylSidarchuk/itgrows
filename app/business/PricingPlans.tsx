"use client"

import { useEffect, useRef, useState } from "react"
import { LADDER_PAY, SAMPLE_PATH, ladderLabels } from "@/lib/geo-pricing"
import LocaleLink from "@/components/i18n/LocaleLink"
import { useLocale, useT } from "@/components/i18n/LocaleProvider"
import { splitLocale, type Locale } from "@/lib/i18n/config"
import { rich } from "@/lib/i18n/rich"
import pricingPlans from "@/lib/i18n/messages/pricingPlans"
import ladder from "@/lib/i18n/messages/ladder"
import { GEO_CHECKED_KEY, GEO_HANDOFF_KEY, handOff, readChecked, type CheckedSite } from "@/lib/geo-handoff"
import { LIFT, LIFT_DARK, NUM, SHINE } from "@/components/geo/motion"

// The pricing block of "/" (compact) and /pricing (full). Since 21 Dec 2026 it sells the ladder (VOS decisions 204
// and 205; Kiryl: «Да, ставим», «и на сайте под это меняй»), the same for every visitor, every number from
// lib/geo-pricing.ts (ladderLabels) and every string from lib/i18n/messages/ladder.ts:
//   1. the AI Visibility Audit, paid once upfront: the main button, straight to Stripe (/pay/audit);
//   2. the 90-Day Sprint, two payments (/pay/sprint is the first; the second is sent for day 45);
//   3. Support after the sprint, a month, 3 months minimum: no button, it follows the sprint.
// Next to them the two guarantees (work and deadlines; the 90-day result, its "*" footnote is the last line of the
// page, app/_home/SiteFooter.tsx) and the way to talk first (the founder's calendar). The full block keeps the quick
// check's line and the detailed report (included with an account) above the ladder.
// Before 21 Dec 2026 this block sold Business $499 a month and Pro $1,000 a month: git tag
// prices-499-pro1000-before-ladder-2112.
//
// The /pay links carry utm_source=site-pricing (app/pay/[plan]/route.ts treats an untagged open from our own page as
// a possible robot), the page's language (Checkout speaks it) and the site checked in this browser (Checkout's
// website field comes filled in).
const payHref = (path: string, locale: Locale, site?: string) =>
  `${path}?utm_source=site-pricing&lang=${locale}${site ? `&site=${encodeURIComponent(site)}` : ""}`
// The report: the account first, then the site; the cabinet builds the report and shows it.
const REPORT_HREF = `/signup?from=ai-check&callbackUrl=${encodeURIComponent("/business/dashboard/visibility")}`
const siteHref = (site: string) =>
  `/signup?from=ai-check&site=${encodeURIComponent(site)}&callbackUrl=${encodeURIComponent(
    `/business/dashboard/visibility?site=${encodeURIComponent(site)}`
  )}`

// The path without its language prefix, so "/" and "/de" count as one page in the funnel.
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
  if (href.startsWith("/pay/") || href.startsWith("#"))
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
  return (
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
  /** Talking to us before paying: the founder's calendar. */
  planHref: string
  planLabel: string
  /** What the work includes (geoIncluded(locale) from GeoSections): kept in the page's structured data and FAQ. */
  included: readonly string[]
  /** "/" shows the ladder and the guarantees; /pricing adds the check's line and the detailed report. */
  compact?: boolean
}) {
  const m = useT(pricingPlans)
  const l = useT(ladder)
  const locale = useLocale()
  const P = ladderLabels(locale)
  void included
  void planLabel

  // The site checked in this browser ("/"'s check leaves it in itg_geo_checked): read after mounting, again each time
  // the block comes into view, and when another tab changes it.
  const [checked, setChecked] = useState<CheckedSite | null>(null)
  const lineRef = useRef<HTMLDivElement>(null)
  const seen = useRef(false)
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
            { threshold: 0.3 }
          )
        : null
    if (el && io) io.observe(el)
    return () => {
      window.removeEventListener("storage", onStorage)
      io?.disconnect()
    }
  }, [locale])

  const onSite = (where: "answers" | "report") => {
    if (!checked) return
    handOff(checked.site, checked.named, checked.of)
    const quick = { domain: checked.site, named: checked.named ?? undefined, of: checked.of ?? undefined }
    track(locale, where, quick)
    if (where === "answers") send(locale, "geo_cta_click", { where: "pricing", ...quick })
  }

  const site = checked?.site
  const stepLabel = (n: number, dark?: boolean) => (
    <p className={`text-[11px] uppercase tracking-[0.15em] font-bold ${dark ? "text-violet-300" : "text-violet-700"}`}>{l.step[n]}</p>
  )

  const ladderCards = (
    <div ref={lineRef} className="grid md:grid-cols-3 gap-4 mt-6 sm:mt-8 text-left">
      {/* 1. The audit: the main button */}
      <div id="audit" className={`reveal group scroll-mt-20 rounded-2xl bg-[#1b1916] text-white p-6 sm:p-7 flex flex-col ${LIFT_DARK}`}>
        {stepLabel(0, true)}
        <h3 className="mt-1 font-bold text-lg">{l.auditTitle}</h3>
        <p className="mt-3 flex items-baseline gap-2">
          <span className={`text-4xl font-extrabold tabular-nums ${NUM}`}>{P.audit}</span>
        </p>
        <p className="text-sm text-white/70 mt-1">{l.oneTime}</p>
        <ul className="mt-5 space-y-2.5 text-sm text-white/85">
          {l.auditPoints.map((f) => (
            <Tick key={f} dark>
              {f}
            </Tick>
          ))}
        </ul>
        <p className="mt-4 text-sm text-violet-200">{l.auditCredit(P.sprintLeft)}</p>
        <div className="mt-auto pt-6">
          <Go
            href={payHref(LADDER_PAY.audit, locale, site)}
            onClick={() => track(locale, "audit")}
            className={`block text-center rounded-xl bg-white text-[#1b1916] hover:bg-violet-50 px-5 py-3 text-sm font-semibold ${SHINE}`}
          >
            {l.auditCta} — {P.audit}
          </Go>
        </div>
      </div>

      {/* 2. The sprint */}
      <div id="sprint" className={`reveal group scroll-mt-20 rounded-2xl bg-white border-2 border-violet-200 p-6 sm:p-7 flex flex-col ${LIFT}`}>
        {stepLabel(1)}
        <h3 className="mt-1 font-bold text-lg">{l.sprintTitle}</h3>
        <p className="mt-3 flex items-baseline gap-2">
          <span className={`text-4xl font-extrabold tabular-nums ${NUM}`}>{P.sprint}</span>
        </p>
        <p className="text-sm text-slate-600 mt-1">{l.sprintPay(P.sprintHalf)}</p>
        <ul className="mt-5 space-y-2.5 text-sm text-slate-700">
          {l.sprintPoints.map((f) => (
            <Tick key={f}>{f}</Tick>
          ))}
        </ul>
        <div className="mt-auto pt-6">
          <Go
            href={payHref(LADDER_PAY.sprint, locale, site)}
            onClick={() => track(locale, "sprint")}
            className={`block text-center rounded-xl border border-violet-300 text-violet-800 hover:bg-violet-50 px-5 py-3 text-sm font-semibold ${SHINE}`}
          >
            {l.sprintCta}
          </Go>
        </div>
      </div>

      {/* 3. Support: follows the sprint, no button */}
      <div id="support" className={`reveal group scroll-mt-20 rounded-2xl bg-white border border-black/10 p-6 sm:p-7 flex flex-col ${LIFT}`}>
        {stepLabel(2)}
        <h3 className="mt-1 font-bold text-lg">{l.supportTitle}</h3>
        <p className="mt-3 flex items-baseline gap-1.5">
          <span className={`text-4xl font-extrabold tabular-nums ${NUM}`}>{P.support}</span>
          <span className="text-slate-500 font-semibold">{l.perMonth}</span>
        </p>
        <p className="text-sm text-slate-600 mt-1">{l.supportNote}</p>
        <ul className="mt-5 space-y-2.5 text-sm text-slate-700">
          {l.supportPoints.map((f) => (
            <Tick key={f}>{f}</Tick>
          ))}
        </ul>
      </div>
    </div>
  )

  const guarantees = (
    <div className="mt-4 rounded-2xl border border-violet-300/60 bg-violet-50/60 p-6 sm:p-7 text-left">
      <p className="text-[11px] uppercase tracking-[0.15em] font-bold text-violet-700">{l.guaranteesTitle}</p>
      <div className="mt-3 grid sm:grid-cols-2 gap-5">
        <div>
          <p className="font-bold">{l.workTitle}</p>
          <p className="mt-1 text-sm text-slate-700 leading-6">{l.workText}</p>
        </div>
        <div>
          <p className="font-bold">{l.resultTitle}</p>
          <p className="mt-1 text-sm text-slate-700 leading-6">{l.resultText}</p>
        </div>
      </div>
      <p className="mt-4 text-xs text-slate-500">{l.noPromise}</p>
    </div>
  )

  const talk = (
    <>
      <p className="mt-5 text-center text-sm">
        <Go href={planHref} onClick={() => track(locale, "plan_talk")} className="font-semibold text-violet-700 hover:underline">
          {l.call}
        </Go>
      </p>
      <p className="mt-2 text-center text-xs text-slate-500">{l.billedBy}</p>
    </>
  )

  if (compact) {
    return (
      <div className="max-w-5xl mx-auto">
        <h2 className="text-[28px] leading-[34px] sm:text-4xl sm:leading-[44px] font-extrabold tracking-tight text-center">{l.h2}</h2>
        <p className="mt-3 text-center text-base text-slate-600">{l.lead}</p>
        {ladderCards}
        {guarantees}
        {talk}
      </div>
    )
  }
  return (
    <div className="max-w-5xl mx-auto">
      <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-center">{l.h2}</h2>
      <p className="mt-3 text-center text-base text-slate-600">{l.lead}</p>
      <p className="mt-2 text-center text-sm text-slate-600 break-words">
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
      {ladderCards}
      {guarantees}
      <p className="mt-4 text-xs text-slate-500 leading-relaxed text-center">{m.notIncluded}</p>

      {/* The detailed report, included with an account: the diagnosis before any payment. */}
      <div className={`reveal group mt-4 rounded-2xl bg-white border border-black/10 p-6 sm:p-7 grid md:grid-cols-[1fr_auto] gap-4 items-center ${LIFT}`}>
        <div>
          <h3 className="font-bold text-lg">{m.reportTitle}</h3>
          <p className="text-sm text-slate-600 mt-1">
            {m.free} {m.withAccount}. {m.reportLine}
          </p>
        </div>
        <div className="flex flex-col gap-2 md:items-end">
          <Go
            href={checked ? siteHref(checked.site) : REPORT_HREF}
            onClick={() => (checked ? onSite("report") : track(locale, "report"))}
            className="text-center rounded-xl border border-violet-300 text-violet-800 hover:bg-violet-50 px-5 py-2.5 text-sm font-semibold"
          >
            {m.getReport}
          </Go>
          <LocaleLink href={SAMPLE_PATH} onClick={() => track(locale, "sample")} className="text-center text-sm font-semibold text-violet-700 hover:underline">
            {m.seeSample}
          </LocaleLink>
        </div>
      </div>
      {talk}
    </div>
  )
}
