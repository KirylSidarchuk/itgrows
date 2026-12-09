import type { ReactNode } from "react"
import Link from "next/link"
import type { Locale } from "@/lib/i18n/config"
import { t } from "@/lib/i18n/messages"
import { formatNumber } from "@/lib/i18n/format"
import homeV2 from "@/lib/i18n/messages/homeV2"

// Real results on "/", right under the check. Kiryl 09.12.2026 (decision №93): all five cases, no "our product"
// tag, and a "without us / with us over 12 weeks" chart like the cabinet's. Every figure is from the GEO Results
// Update of 25 Nov 2026 (Google Search Console and Bing Webmaster Tools to 23 Nov 2026, our own count of 80
// answers). The conditions (which sites are ours, the practice shown without its name, how the 80 answers are
// counted) are on the method page, linked under the cards.
const D = {
  ortho: { before: 181, after: 3928 },
  firma: { before: 8, after: 17 },
  magiscan: { before: 6, after: 15 },
  appslift: { growth: 1.08 },
  freight: { customers: 2 },
} as const

// The practice's Google AI-answer impressions per week (Search Console, weeks Monday to Sunday, 1 Sep to
// 23 Nov 2026), read off the weekly chart of the same report; the last week is its labelled 2,149. The first
// article went out on 29 October, in week 9. Small weeks are rounded to the nearest 10.
const WEEKS = [30, 10, 10, 30, 30, 40, 40, 30, 40, 330, 840, 2149] as const
const FIRST_WITH_US = 8 // index of the week of the first article
const FLAT = 30 // the eight weeks before us, their typical week

function WeeksChart({ locale }: { locale: Locale }) {
  const m = t(locale, homeV2)
  const n = (x: number) => formatNumber(locale, x)
  const W = 640
  const H = 260
  const L = 44
  const R = W - 16
  const T = 28
  const B = H - 34
  const max = 2500
  const x = (i: number) => L + ((R - L) * i) / (WEEKS.length - 1)
  const y = (v: number) => B - ((B - T) * v) / max
  const path = (from: number, to: number) =>
    WEEKS.slice(from, to + 1)
      .map((v, k) => `${k ? "L" : "M"}${x(from + k).toFixed(1)},${y(v).toFixed(1)}`)
      .join(" ")
  const withUs = path(FIRST_WITH_US, WEEKS.length - 1)
  const area = `${withUs} L${x(WEEKS.length - 1).toFixed(1)},${B} L${x(FIRST_WITH_US).toFixed(1)},${B} Z`
  const ticks = [0, 1000, 2000]
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="block w-full h-auto"
      role="img"
      aria-label={m.chartAria(WEEKS.map((v) => n(v)).join(", "))}
    >
      {ticks.map((v) => (
        <g key={v}>
          <line x1={L} x2={R} y1={y(v)} y2={y(v)} stroke={v === 0 ? "#cbd5e1" : "#eef0f3"} strokeWidth={1} />
          <text x={L - 8} y={y(v) + 4} fontSize={12} fill="#64748b" textAnchor="end">
            {v === 0 ? "0" : `${v / 1000}k`}
          </text>
        </g>
      ))}
      <rect x={x(FIRST_WITH_US)} y={T - 14} width={R - x(FIRST_WITH_US)} height={B - T + 14} fill="#f5f3ff" />
      <line x1={x(FIRST_WITH_US)} x2={x(FIRST_WITH_US)} y1={T - 14} y2={B} stroke="#a78bfa" strokeWidth={1} strokeDasharray="4 4" />
      <text x={(L + x(FIRST_WITH_US)) / 2} y={T} fontSize={13} fontWeight={700} fill="#64748b" textAnchor="middle">
        {m.chartWithout}
      </text>
      <text x={(x(FIRST_WITH_US) + R) / 2} y={T} fontSize={13} fontWeight={700} fill="#6d28d9" textAnchor="middle">
        {m.chartWith}
      </text>
      {/* Without us, had nothing changed: the flat line carried on through the weeks with us. */}
      <line x1={x(FIRST_WITH_US)} x2={R} y1={y(FLAT)} y2={y(FLAT)} stroke="#94a3b8" strokeWidth={2} strokeDasharray="2 5" />
      <path d={path(0, FIRST_WITH_US)} fill="none" stroke="#94a3b8" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
      <path d={area} fill="#7c3aed" fillOpacity={0.12} />
      <path d={withUs} fill="none" stroke="#7c3aed" strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
      {WEEKS.map((v, i) => (
        <circle key={i} cx={x(i)} cy={y(v)} r={i >= FIRST_WITH_US ? 4.5 : 3} fill={i >= FIRST_WITH_US ? "#7c3aed" : "#94a3b8"} stroke="#fff" strokeWidth={1.5} />
      ))}
      <text x={x(WEEKS.length - 1) - 8} y={y(WEEKS[WEEKS.length - 1]) + 4} fontSize={15} fontWeight={800} fill="#1b1916" textAnchor="end">
        {n(WEEKS[WEEKS.length - 1])}
      </text>
      {WEEKS.map((_, i) =>
        i % 2 === 0 || i === WEEKS.length - 1 ? (
          <text key={i} x={x(i)} y={B + 20} fontSize={12} fill="#64748b" textAnchor="middle">
            {m.chartWeek(i + 1)}
          </text>
        ) : null,
      )}
    </svg>
  )
}

export default function Cases({ locale, id, cta }: { locale: Locale; id?: string; cta?: ReactNode }) {
  const m = t(locale, homeV2)
  const n = (x: number) => formatNumber(locale, x)
  const times = formatNumber(locale, D.ortho.after / D.ortho.before, { maximumFractionDigits: 1 })
  const pct = formatNumber(locale, D.appslift.growth, { style: "percent", maximumFractionDigits: 0, signDisplay: "always" })
  const card = "rounded-2xl bg-white border border-black/10 p-5 sm:p-6 flex flex-col"
  const big = "text-[40px] leading-none font-extrabold tabular-nums text-violet-700 whitespace-nowrap"
  const small: { key: string; name: string; href: string; big: string; cap: string }[] = [
    { key: "firma", name: "firma-ausland.de", href: "https://firma-ausland.de", big: `${n(D.firma.before)} → ${n(D.firma.after)}`, cap: m.firmaCap },
    { key: "magiscan", name: "MagiScan", href: "https://magiscan.app", big: `${n(D.magiscan.before)} → ${n(D.magiscan.after)}`, cap: m.firmaCap },
    { key: "appslift", name: "AppsLift", href: "https://appslift.com", big: pct, cap: m.orthoCap },
    { key: "freight", name: "FreightSizer", href: "https://freightsizer.ai", big: n(D.freight.customers), cap: m.freightCap },
  ]
  return (
    <section id={id} className="px-4 sm:px-6 py-14 sm:py-24 scroll-mt-16">
      <div className="max-w-[1040px] mx-auto">
        <h2 className="text-[28px] leading-[34px] sm:text-4xl sm:leading-[44px] font-extrabold tracking-tight text-center">{m.casesH2}</h2>
        <div className={`${card} mt-6 sm:mt-10`} data-case="ortho">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-slate-600">{m.orthoName}</p>
              <p className="mt-1 text-xl sm:text-2xl font-extrabold tracking-tight">{m.chartTitle}</p>
            </div>
            <p className="text-sm text-slate-600 sm:text-right">
              <span className="text-[32px] leading-none font-extrabold tabular-nums text-violet-700">{times}×</span>
              <br />
              {m.orthoCap} · {n(D.ortho.before)} → {n(D.ortho.after)}
            </p>
          </div>
          <div className="mt-4">
            <WeeksChart locale={locale} />
          </div>
          <p className="mt-2 text-xs text-slate-500">{m.chartSource}</p>
        </div>
        <div className="mt-4 grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {small.map((c) => (
            <a key={c.key} href={c.href} target="_blank" rel="noopener" data-case={c.key} className={`${card} hover:border-violet-300`}>
              <p className="text-sm font-semibold text-slate-600">{c.name}</p>
              <p className={`mt-3 ${big}`}>{c.big}</p>
              <p className="mt-3 text-base text-slate-700">{c.cap}</p>
            </a>
          ))}
        </div>
        <p className="mt-5 text-center text-sm text-slate-500">
          {m.casesNote}{" "}
          <Link href="/business/how-we-measure-ai-visibility" className="font-semibold text-violet-700 hover:underline">
            {m.howMeasure}
          </Link>
        </p>
        {cta}
      </div>
    </section>
  )
}
