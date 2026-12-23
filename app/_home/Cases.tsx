import type { ReactNode } from "react"
import Link from "next/link"
import { INTL_LOCALE, type Locale } from "@/lib/i18n/config"
import { t } from "@/lib/i18n/messages"
import { formatNumber } from "@/lib/i18n/format"
import homeV2 from "@/lib/i18n/messages/homeV2"

// Real results on "/", right under the check. Kiryl 09.12.2026 (decision №93): a "without us / with us" chart like the
// cabinet's. 21.12.2026 (coordinator, Kiryl «Да, ставь»; «кейсов на сайте чем больше тем лучше»; firma-ausland and our own
// site are not shown): two big cards with charts (the orthopedic practice, MagiScan) and three small ones. Every figure is
// from the data of 19.12.2026 (~/Downloads/gsc_shots/data: series_2026-12.json from Google Search Console by day to
// 19.12, bing_citations_2026-12.json from Bing Webmaster Tools AI Performance, assistant_mentions_2026-12.json from our
// own counts of 80 answers in geo_runs). Comparison windows: the practice 01.10–28.10 against 16.11–13.12, MagiScan
// 28.09–25.10 against 16.11–13.12; no week is drawn before it is over (the week of 14.12 is not). The clinics are shown
// without their names and without a link. The conditions are on the method page, linked under the cards.
const D = {
  ortho: { before: 176, after: 13148, answers: [12, 28], copilot: [0, 250] },
  magiscan: { before: 9828, after: 48517, clicks: [505, 1056], answers: [6, 28] },
  plastic: { answers: [10, 27] },
  freight: { answers: [18, 28], customers: 2 },
  appslift: { growth: 1.08 },
} as const

// The practice's Google AI-answer impressions per week (Search Console → Generative AI features, daily rows summed
// Monday to Sunday). Without us: the 8 weeks before the week of the first article (31 Aug to 25 Oct). With us: from the
// week of the first article (29 Oct) to the last full week (7 to 13 Dec). The mid-August spike (378 and 279, before our
// work) is outside the window and named in the source line.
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
  { w: "2026-12-07", v: 3893 },
] as const
// MagiScan's Google impressions per week (Search Console, web search). Without us: 31 Aug to 25 Oct. With us: from the
// week the blog was rebuilt (26 Oct) to the week of 7 Dec.
const MS_WITHOUT = [
  { w: "2026-08-31", v: 2911 },
  { w: "2026-09-07", v: 2966 },
  { w: "2026-09-14", v: 2821 },
  { w: "2026-09-21", v: 3009 },
  { w: "2026-09-28", v: 2578 },
  { w: "2026-10-05", v: 2143 },
  { w: "2026-10-12", v: 2301 },
  { w: "2026-10-19", v: 2806 },
] as const
const MS_WITH = [
  { w: "2026-10-26", v: 3520 },
  { w: "2026-11-02", v: 4658 },
  { w: "2026-11-09", v: 5982 },
  { w: "2026-11-16", v: 5742 },
  { w: "2026-11-23", v: 10619 },
  { w: "2026-11-30", v: 15068 },
  { w: "2026-12-07", v: 17088 },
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

type Pts = readonly { w: string; v: number }[]

function BigCase({
  locale,
  name,
  title,
  times,
  cap,
  stats,
  without,
  withUs,
  source,
  tag,
}: {
  locale: Locale
  name: string
  title: string
  times: string
  cap: string
  stats: string[]
  without: Pts
  withUs: Pts
  source: string
  tag: string
}) {
  const m = t(locale, homeV2)
  return (
    <div className="rounded-2xl bg-white border border-black/10 p-5 sm:p-6 flex flex-col" data-case={tag}>
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-slate-600">{name}</p>
          <p className="mt-1 text-xl sm:text-2xl font-extrabold tracking-tight">{title}</p>
        </div>
        <p className="text-sm text-slate-600 sm:text-right">
          <span className="text-[32px] leading-none font-extrabold tabular-nums text-violet-700">{times}</span>
          <br />
          {cap}
        </p>
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-700">
        {stats.map((x) => (
          <li key={x} className="tabular-nums">
            <span className="text-violet-600">●</span> {x}
          </li>
        ))}
      </ul>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {[
          { key: "without", head: m.chartWithout, points: without, tone: "gray" as const },
          { key: "with", head: m.chartWith, points: withUs, tone: "violet" as const },
        ].map((c) => (
          <div key={c.key} className={`rounded-xl p-4 ${c.tone === "violet" ? "bg-violet-50" : "bg-[#f8f7f6]"}`}>
            <p className={`text-sm font-bold ${c.tone === "violet" ? "text-violet-700" : "text-slate-600"}`}>
              {c.head} · {m.chartWeeks(c.points.length)}
            </p>
            <div className="mt-2">
              <WeekChart locale={locale} label={`${title}, ${c.head}, ${m.chartWeeks(c.points.length)}`} points={c.points} tone={c.tone} />
            </div>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-slate-500">{source}</p>
    </div>
  )
}

export default function Cases({ locale, id, cta }: { locale: Locale; id?: string; cta?: ReactNode }) {
  const m = t(locale, homeV2)
  const n = (x: number) => formatNumber(locale, x)
  const arrow = (a: readonly number[]) => `${n(a[0])} → ${n(a[1])}`
  // Kiryl's mock-up: "74×" for the practice (13,148 / 176 = 74.7, shown whole), one decimal for MagiScan (4.9).
  const orthoTimes = `${formatNumber(locale, Math.floor(D.ortho.after / D.ortho.before))}×`
  const msTimes = `${formatNumber(locale, D.magiscan.after / D.magiscan.before, { maximumFractionDigits: 1 })}×`
  const pct = formatNumber(locale, D.appslift.growth, { style: "percent", maximumFractionDigits: 0, signDisplay: "always" })
  const card = "rounded-2xl bg-white border border-black/10 p-5 sm:p-6 flex flex-col"
  const big = "text-[40px] leading-none font-extrabold tabular-nums text-violet-700 whitespace-nowrap"
  const small: { key: string; name: string; href?: string; big: string; cap: string; note?: string }[] = [
    { key: "plastic", name: m.plasticName, big: arrow(D.plastic.answers), cap: m.firmaCap },
    { key: "freight", name: `FreightSizer, ${m.ownProduct}`, href: "https://freightsizer.ai", big: arrow(D.freight.answers), cap: m.firmaCap, note: `${n(D.freight.customers)} ${m.freightCap}` },
    { key: "appslift", name: `AppsLift, ${m.ownCompany}`, href: "https://appslift.com", big: pct, cap: m.orthoCap },
  ]
  return (
    <section id={id} className="px-4 sm:px-6 py-14 sm:py-24 scroll-mt-16">
      <div className="max-w-[1040px] mx-auto">
        <h2 className="text-[28px] leading-[34px] sm:text-4xl sm:leading-[44px] font-extrabold tracking-tight text-center">{m.casesH2}</h2>
        <div className="mt-6 sm:mt-10 space-y-4">
          <BigCase
            locale={locale}
            tag="ortho"
            name={m.orthoName}
            title={m.chartTitle}
            times={orthoTimes}
            cap={`${m.orthoCap} · ${arrow([D.ortho.before, D.ortho.after])}`}
            stats={[`${arrow(D.ortho.answers)} ${m.firmaCap}`, `${arrow(D.ortho.copilot)} ${m.copilotCap}`]}
            without={WITHOUT}
            withUs={WITH}
            source={m.chartSource}
          />
          <BigCase
            locale={locale}
            tag="magiscan"
            name={`MagiScan, ${m.ownApp}`}
            title={m.msChartTitle}
            times={msTimes}
            cap={`${m.msCap} · ${arrow([D.magiscan.before, D.magiscan.after])}`}
            stats={[`${arrow(D.magiscan.clicks)} ${m.msClicks}`, `${arrow(D.magiscan.answers)} ${m.firmaCap}`]}
            without={MS_WITHOUT}
            withUs={MS_WITH}
            source={m.msSource}
          />
        </div>
        <div className="mt-4 grid gap-4 grid-cols-1 sm:grid-cols-3">
          {small.map((c) => {
            const body = (
              <>
                <p className="text-sm font-semibold text-slate-600">{c.name}</p>
                <p className={`mt-3 ${big}`}>{c.big}</p>
                <p className="mt-3 text-base text-slate-700">{c.cap}</p>
                {c.note && <p className="mt-1 text-sm text-slate-500">{c.note}</p>}
              </>
            )
            return c.href ? (
              <a key={c.key} href={c.href} target="_blank" rel="noopener" data-case={c.key} className={`${card} hover:border-violet-300`}>
                {body}
              </a>
            ) : (
              <div key={c.key} data-case={c.key} className={card}>
                {body}
              </div>
            )
          })}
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
