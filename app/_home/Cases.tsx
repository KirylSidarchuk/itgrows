import type { ReactNode } from "react"
import Link from "next/link"
import { INTL_LOCALE, type Locale } from "@/lib/i18n/config"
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

// The practice's Google AI-answer impressions per week, from its Search Console (Performance → Generative AI
// features, daily rows summed Monday to Sunday), read 9 Dec 2026. Kiryl 09.12.2026: two charts, each on its own
// scale, "without us" not a line along zero and "with us" the climb. Without us: the 8 weeks before the week of
// the first article (31 Aug to 25 Oct). With us: from the week of the first article (29 Oct) to the last full week
// (30 Nov to 6 Dec); no week is drawn before it is over. The mid-August spike (378 and 279, before our work) is
// outside the window and named in the source line.
const WITHOUT = [
  { w: "2026-08-31", v: 34 },
  { w: "2026-09-07", v: 23 },
  { w: "2026-09-14", v: 19 },
  { w: "2026-09-21", v: 34 },
  { w: "2026-09-28", v: 40 },
  { w: "2026-10-05", v: 54 },
  { w: "2026-10-12", v: 45 },
  { w: "2026-10-19", v: 37 },
] as const
const WITH = [
  { w: "2026-10-26", v: 46 },
  { w: "2026-11-02", v: 335 },
  { w: "2026-11-09", v: 849 },
  { w: "2026-11-16", v: 2149 },
  { w: "2026-11-23", v: 3331 },
  { w: "2026-11-30", v: 3775 },
] as const

function niceMax(v: number) {
  const p = 10 ** Math.floor(Math.log10(v))
  const steps = [1, 2, 2.5, 5, 10]
  for (const s of steps) if (v <= s * p) return s * p
  return 10 * p
}

function WeekChart({
  locale,
  label,
  points,
  tone,
}: {
  locale: Locale
  label: string
  points: readonly { w: string; v: number }[]
  tone: "gray" | "violet"
}) {
  const m = t(locale, homeV2)
  const n = (x: number) => formatNumber(locale, x)
  const day = new Intl.DateTimeFormat(INTL_LOCALE[locale], { day: "numeric", month: "short", timeZone: "UTC" })
  const W = 480
  const H = 220
  const L = 44
  const R = W - 18
  const T = 24
  const B = H - 30
  const max = niceMax(Math.max(...points.map((p) => p.v)) * 1.1)
  const ticks = [0, max / 2, max]
  const x = (i: number) => L + ((R - L) * i) / (points.length - 1)
  const y = (v: number) => B - ((B - T) * v) / max
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ")
  const area = `${line} L${x(points.length - 1).toFixed(1)},${B} L${x(0).toFixed(1)},${B} Z`
  const color = tone === "violet" ? "#7c3aed" : "#64748b"
  const last = points[points.length - 1]
  const tick = (v: number) => (v >= 1000 ? `${formatNumber(locale, v / 1000, { maximumFractionDigits: 1 })}k` : n(v))
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="block w-full h-auto"
      role="img"
      aria-label={m.chartAria(label, points.map((p) => `${day.format(new Date(p.w))} ${n(p.v)}`).join(", "))}
    >
      {ticks.map((v) => (
        <g key={v}>
          <line x1={L} x2={R} y1={y(v)} y2={y(v)} stroke={v === 0 ? "#cbd5e1" : "#eef0f3"} strokeWidth={1} />
          <text x={L - 8} y={y(v) + 4} fontSize={12} fill="#64748b" textAnchor="end">
            {tick(v)}
          </text>
        </g>
      ))}
      <path d={area} fill={color} fillOpacity={tone === "violet" ? 0.14 : 0.08} />
      <path d={line} fill="none" stroke={color} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
      {points.map((p, i) => (
        <circle key={p.w} cx={x(i)} cy={y(p.v)} r={4} fill={color} stroke="#fff" strokeWidth={1.5} />
      ))}
      <text x={x(points.length - 1) - 8} y={y(last.v) - 9} fontSize={15} fontWeight={800} fill="#1b1916" textAnchor="end">
        {n(last.v)}
      </text>
      {points.map((p, i) =>
        i === points.length - 1 || (i % (points.length > 6 ? 3 : 2) === 0 && points.length - 1 - i >= (points.length > 6 ? 3 : 2)) ? (
          <text key={p.w} x={x(i)} y={B + 20} fontSize={12} fill="#64748b" textAnchor={i === 0 ? "start" : i === points.length - 1 ? "end" : "middle"}>
            {day.format(new Date(p.w))}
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
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {[
              { key: "without", head: m.chartWithout, weeks: WITHOUT.length, points: WITHOUT, tone: "gray" as const },
              { key: "with", head: m.chartWith, weeks: WITH.length, points: WITH, tone: "violet" as const },
            ].map((c) => (
              <div key={c.key} className={`rounded-xl p-4 ${c.tone === "violet" ? "bg-violet-50" : "bg-[#f8f7f6]"}`}>
                <p className={`text-sm font-bold ${c.tone === "violet" ? "text-violet-700" : "text-slate-600"}`}>
                  {c.head} · {m.chartWeeks(c.weeks)}
                </p>
                <div className="mt-2">
                  <WeekChart locale={locale} label={`${c.head}, ${m.chartWeeks(c.weeks)}`} points={c.points} tone={c.tone} />
                </div>
              </div>
            ))}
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
