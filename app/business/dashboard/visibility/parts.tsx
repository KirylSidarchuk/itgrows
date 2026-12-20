"use client"

// The pieces of the AI-visibility page. Rules that hold on every card: counts, never percentages or
// scores; "you" is violet, everyone else slate; an assistant that could not be checked is shown as
// such and left out of the totals — it never counts as "not named"; nothing is projected, except the
// forecast an account without the plan sees under its day-0 report (charts.tsx Forecast, 6 Nov 2026).
//
// The detailed report is free once an account is created (since 27 Oct 2026) and always arrives
// whole: every question with its answers, everyone named instead, every cited source. An account gets
// it for one site, and a connection for one (lib/geo-pricing.ts); past that the page says "contact us
// and we'll run it for you" (AddSite), never a price.
//
// What is sold, said the same way on every page: the report is the diagnosis plus the plan of what
// WE do about it; the plan is us doing that work. The report never teaches how to do it yourself:
// a step says what we do, why (the evidence) and what it should change — no how-to, no guides.
// Clients on the plan, and clients we set up by hand (site.client), read each step with where it
// stands (site.work): the article's state, the launch items behind a fix, or what we set by hand;
// "Planned" until there is something to say. Never why, never our notes, never a forecast.

import { callUrl } from "@/lib/booking"
import { createContext, useContext, useEffect, useState } from "react"
import { ENGINE_ICONS } from "../../engine-icons"
import { YEAR_DISCOUNT, type GeoInterval, type GeoPrices, LADDER, LADDER_USD, LADDER_PAY } from "@/lib/geo-pricing"
import { usePlanPrices } from "@/components/geo/PriceProvider"
import { listQuestions } from "@/lib/geo-list-question"
import { useT } from "@/components/i18n/LocaleProvider"
import visibilityOpening from "@/lib/i18n/messages/visibilityOpening"
import visibilityVoice from "@/lib/i18n/messages/visibilityVoice"
import visibilityNamed from "@/lib/i18n/messages/visibilityNamed"
import { PendingReward, ReportRewards, liveReward, usePromo } from "../launch-wheel"
import { GrowthChart, type GrowthPoint } from "./charts"

export interface EngineAnswer {
  named: number
  cited: number
  samples: number
  errors: number
  snippet: string
  sources: string[]
  named_instead: string[]
}
export interface Row {
  q: string
  engines?: Record<string, EngineAnswer>
}
export interface Summary {
  named: number
  of: number
  engines: Record<string, { named: number; of: number }>
  named_instead: { name: string; count: number }[]
  own_cited?: number
  sources?: { domain: string; count: number; type: string }[]
  previous?: { kind: string; finished_at: string; named: number; of: number }
  changes?: Change[]
}
export type Change =
  | { type: "new"; engine: string; q: string }
  | { type: "lost"; engine: string; q: string }
  | { type: "rival"; name: string; count: number }
export interface Report {
  /** The run, to open it from the history. */
  id?: string
  kind: string
  finishedAt: string
  engines: string[]
  samples: number
  summary: Summary
  rows: Row[]
  /** How the mentions split between the site and the businesses named instead (ShareOfVoice); null or
   *  absent when the VM has not stored it for this report. */
  voice?: Voice | null
}
/** One report's share of voice as geo_check/sov.py stores it (geo_run_metrics, lib/geo-report.ts voiceOf).
 *  Counted by question x assistant: `you` = pairs whose answers name the site in the text, `mentions` =
 *  that plus every rival's pairs, `link_only` = pairs that only link to the site, `capped` = pairs where
 *  the extractor's 6 names were reached. */
export interface VoiceCount {
  pairs: number
  you: number
  link_only: number
  mentions: number
  capped: number
}
export interface Voice {
  v: number
  /** v3: false when sov.py could not find a count of "Named instead of you" (the card then shows no names). */
  aligned?: boolean
  /** brands: the other businesses named; ahead: those named in more pairs than the site's count on "Named
   *  instead of you" (summary.named: the name in the text or only a link; v3 and older: the text alone). */
  all: VoiceCount & { brands: number; ahead: number }
  engines: Record<string, VoiceCount & { top: { name: string; count: number }[] }>
  rivals: { name: string; count: number; engines: Record<string, number> }[]
  /** How the answers that name the site present it (lib/geo-report.ts toneOf, geo_check/tone.py); null or
   *  absent until the model has read them. */
  tone?: VoiceToneData | null
}
export type ToneKind = "recommended" | "neutral" | "caveat" | "negative" | "unsure"
export interface VoiceToneData {
  /** answers whose text names the site, read by the model ("other", the name meant someone else, left out) */
  read: number
  counts: Record<ToneKind, number>
  /** up to 3 quotes copied from the answers, what holds something against the site first */
  examples: { tone: ToneKind; quote: string; engine: string; question: string }[]
}
/** A row of the block: a count and what it counts, or only what was done on the site (n null). */
export interface WorkRow {
  n: string | null
  label: string | null
  most?: { text: string; href: string; title: string } | null
  items?: { href?: string; title?: string; text?: string; subs?: string[] }[]
  subs?: string[]
  fixesTitle?: string
  fixes?: string[]
}

export interface WorkResult {
  month: string
  monthName: string
  lang: string
  title: string
  rows: WorkRow[]
  note?: string | null
}

export interface SiteReport {
  domain: string
  business: string | null
  language: string | null
  city: string | null
  offering: string | null
  plan: string
  followedAt: string
  /** A client we set up by hand (geo_clients) who owns this domain: read like a site on the plan. */
  client?: boolean
  /** The plan is billed by invoice: no Stripe subscription or card behind it (lib/geo-report.ts). */
  invoiced?: boolean
  planInterval?: GeoInterval | null
  pending: {
    kind: string
    status: string
    createdAt: string
    startedAt: string | null
    questions: number
    engines: string[]
    samples: number
    progress: { stage?: string; done?: number; total?: number } | null
  } | null
  failed: boolean
  latest: Report | null
  baseline: Report | null
  /** Every finished report, oldest first, counts only (lib/geo-report.ts). */
  history: HistoryRun[]
  teaser: { engines: string[]; summary: Summary; rows: Row[]; finishedAt: string } | null
  /** A client's own site only: where the plan's work stands (lib/geo-report.ts planWork). */
  work?: PlanWork | null
  /** A client's own site only: what our work delivered, by month, newest first (lib/geo-report.ts workResults). */
  results?: WorkResult[]
  /** The site profile's questions as the generator wrote them, null for a profile written by hand
   *  (lib/geo-list-question.ts generatedQuestions): the answer key that makes questions 1-8 of the
   *  day-0 report list questions. Without it only their words decide. */
  generatedQuestions?: unknown[] | null
}
/** Keyed by the day-0 question as asked, and by launch item or "step:<step id>". */
export interface PlanWork {
  articles: Record<string, PlanArticle>
  launch: Record<string, LaunchState>
  /** The site's articles reach its owner's WordPress as drafts: they go live when the owner publishes them. */
  draft?: boolean
  /** The latest weekly check, per question: named by how many of the assistants it could check. */
  week: { finishedAt: string; samples: number; named: Record<string, { named: number; of: number }> } | null
  day0: { samples: number; named: Record<string, { named: number; of: number }> }
}
export interface PlanArticle {
  state: "scheduled" | "written" | "approval" | "published" | "stopped"
  /** scheduled / written: the day it goes live (YYYY-MM-DD, UTC); approval / published: when it was sent. */
  date: string | null
  url: string | null
  title: string
}
export interface LaunchState {
  status: string
  who: "you" | "us"
  updatedAt: string | null
  /** Belongs in the "Done" list (worked out on the server, so the page never learns how an item was
   *  confirmed). */
  done: boolean
  /** As "Your website" titles it; null for a step of the plan. */
  title: string | null
}
/** One finished report in the history; its answers load when it is opened (/api/geo/report/run). */
export interface HistoryRun {
  id: string
  kind: string
  finishedAt: string
  samples: number
  questions: number
  /** Equal for runs that asked the same questions the same number of times: only those compare. */
  basis: string
  named: number
  of: number
  engines: Record<string, { named: number; of: number }>
  /** What a weekly check was compared with; for the first week of a shorter check, day 0 read that way. */
  previous: { kind: string; finishedAt: string | null; named: number; of: number } | null
}
export interface Audit {
  site: string
  unreachable?: boolean
  robots: { found: boolean; bots: { bot: string; verdict: "blocked" | "allowed" | "wildcard" | "none" }[] }
  /** hostFilter: the answer came from the host's own filter (app/api/business/audit/route.ts): it says
   *  nothing about the crawler, so it is not `blocked`. */
  liveFetch: { bot: string; status: number; blocked: boolean; hostFilter?: boolean }[]
  /** read false: a sitemap did not answer and no page was found another way, so the counts say nothing. */
  surface: { urlCount: number; sitemapKind: "none" | "urlset" | "index"; isFloor: boolean; answerPages: number; partial: boolean; read?: boolean }
  llmsTxt: boolean
  /** False when the check got no page to read: the words and the structured data below say nothing then. */
  pageRead?: boolean
  structuredData: { count: number; types: string[] }
  serverRenderedWords: number
}

/** True on a site that is not theirs for an account on terms we arranged by hand (/api/geo/report noOffer):
 *  the report says nothing about what comes with the plan. */
export const NoPlanTalk = createContext(false)

export const ENGINES = ["chatgpt", "claude", "gemini", "perplexity"]
export const LABEL: Record<string, string> = { chatgpt: "ChatGPT", claude: "Claude", gemini: "Gemini", perplexity: "Perplexity" }

export const card = "rounded-2xl bg-white/90 border border-white shadow-sm p-5 sm:p-6"

const ICON: Record<string, string> = Object.fromEntries(ENGINE_ICONS.map((i) => [i.label, i.d]))

function EngineMark({ engine, className = "w-4 h-4" }: { engine: string; className?: string }) {
  const d = ICON[LABEL[engine]]
  if (!d) return null
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d={d} />
    </svg>
  )
}

/** Answers arrive as markdown; quoted on a card they should read as plain sentences. */
export function plain(s: string) {
  return s
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\[\d+\]/g, "")
    .replace(/\*\*|__|`/g, "")
    .replace(/(^|\s)[*_](\S)/g, "$1$2")
    .replace(/(\S)[*_](?=\s|$|[.,;:!?])/g, "$1")
    .replace(/#{1,6}\s+/g, "")
    .replace(/\s+[-•]\s+/g, " · ")
    .replace(/\s+/g, " ")
    .trim()
}
const label = "text-[11px] font-bold uppercase tracking-wide text-slate-500"

export function fmtDate(iso?: string | null) {
  if (!iso) return ""
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
}

function citedByEngine(rows: Row[]) {
  const out: Record<string, number> = {}
  for (const r of rows) for (const [e, a] of Object.entries(r.engines ?? {})) if (a.cited > 0) out[e] = (out[e] ?? 0) + 1
  return out
}

function firstSnippet(rows: Row[], engines: string[]) {
  for (const r of rows)
    for (const e of engines) {
      const a = r.engines?.[e]
      if (a?.snippet) return { e, q: r.q, text: a.snippet }
    }
  return null
}

/** We do the work for this site: it is on the plan, or a client we set up by hand. No offer of the
 *  plan; each step says where it stands. */
export const onPlan = (site: SiteReport) => site.plan === "paid" || site.client === true

/** The report the detailed cards come from: a weekly check of five questions is not the full
 *  picture, so the day-0 report stays it. */
export function fullReport(site: SiteReport) {
  return site.baseline && site.latest && site.latest.rows.length < site.baseline.rows.length ? site.baseline : site.latest
}

// ── banner while the full report runs ─────────────────────────────────────────────────────────

export function Banner({ pending }: { pending: NonNullable<SiteReport["pending"]> }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 15_000)
    return () => clearInterval(t)
  }, [])
  const p = pending.progress ?? {}
  const total = p.total ?? pending.questions * pending.engines.length * pending.samples
  const done = Math.min(p.done ?? 0, total)
  const startedMin = pending.startedAt ? (now - new Date(pending.startedAt).getTime()) / 60000 : 0
  const queuedMin = (now - new Date(pending.createdAt).getTime()) / 60000
  const waiting = pending.status === "queued" && queuedMin > 2
  const weekly = pending.kind === "weekly"
  // The time grows with the asks: 240 (3 asks each) take about 6 minutes, 80 (one each) about 3.
  const minutes = Math.max(3, Math.ceil(1 + total / 50))
  return (
    <section className="rounded-2xl bg-violet-50 border border-violet-200 p-5">
      <p className="font-bold text-violet-900">
        {waiting ? "In the queue" : weekly ? "The new check is running" : "Building your full report"}
      </p>
      <p className="text-sm text-violet-900/80 mt-1 leading-relaxed">
        {waiting
          ? "Many reports are running today. Yours starts as soon as there is room — we'll email you when it's ready."
          : pending.samples > 1
            ? `${pending.questions} buyer questions × ${pending.engines.length} assistants, ${pending.samples} asks each, because answers vary. About 10 minutes; we'll email you.`
            : `${pending.questions} buyer questions × ${pending.engines.length} assistants, each asked once. About ${minutes} minutes; we'll email you.`}
      </p>
      {!waiting && (
        <>
          <div className="mt-3 h-1.5 rounded-full bg-violet-100 overflow-hidden">
            <div className="h-full bg-violet-600 transition-all duration-700" style={{ width: `${total ? Math.max(3, (done / total) * 100) : 3}%` }} />
          </div>
          <p className="text-xs text-violet-900/70 mt-2 tabular-nums">
            {p.stage === "analysing" ? "Reading the answers: who is named, which sites are cited." : `${done} of ${total} asks done`}
          </p>
        </>
      )}
      {startedMin > 20 && <p className="text-xs text-violet-900/70 mt-1">Taking longer than usual. We&apos;ll email you.</p>}
    </section>
  )
}

// ── hero ──────────────────────────────────────────────────────────────────────────────────────

function Tile({ engine, named, of, linked, asking }: { engine: string; named?: number; of?: number; linked?: number; asking?: boolean }) {
  return (
    <div className="rounded-xl bg-[#f8f7f6] px-3.5 py-3">
      <div className={`${label} flex items-center gap-1.5`}>
        <EngineMark engine={engine} className="w-3.5 h-3.5 text-slate-600" />
        {LABEL[engine]}
      </div>
      {asking ? (
        <div className="text-sm font-semibold text-slate-400 mt-1">Asking…</div>
      ) : of ? (
        <>
          <div className="text-xl font-extrabold tabular-nums mt-0.5">
            {named}
            <span className="text-slate-400 text-sm font-bold">/{of}</span>
          </div>
          {linked !== undefined && <div className="text-[11px] text-slate-500 mt-0.5">Linked your site: {linked}</div>}
        </>
      ) : (
        <div className="text-sm font-semibold text-slate-400 mt-1">Couldn&apos;t check</div>
      )}
    </div>
  )
}

export function Hero({ report }: { report: Report }) {
  const noPlanTalk = useContext(NoPlanTalk)
  const l = report
  const s = l.summary
  const engines = ENGINES.filter((e) => s.engines[e])
  const cited = citedByEngine(l.rows)
  const skipped = engines.filter((e) => !s.engines[e].of)
  const snip = firstSnippet(l.rows, engines)
  const nq = l.rows.length
  return (
    <section data-attention="report-count" className={card}>
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <p className={label}>Do AI assistants name you?</p>
        <span className="text-[11px] font-semibold text-slate-600 bg-[#f8f7f6] rounded-full px-2.5 py-1">
          {l.kind === "weekly" ? "Regular check" : "Day-0 report"} · {fmtDate(l.finishedAt)}
        </span>
      </div>
      <div className="mt-3 flex items-baseline gap-2 flex-wrap">
        <span className="text-5xl sm:text-6xl font-extrabold tracking-tight text-violet-600 tabular-nums">{s.named}</span>
        <span className="text-xl font-bold text-slate-400">of {s.of} answers named you</span>
      </div>
      <p className="text-sm text-slate-600 mt-2 leading-relaxed">
        {nq} questions your buyers ask × {engines.length - skipped.length} assistants.{" "}
        {l.samples > 1 ? `An answer counts if you were named in at least 1 of ${l.samples} asks.` : "One ask each."}
        {skipped.length > 0 && ` ${skipped.map((e) => LABEL[e]).join(", ")} couldn't be checked and ${skipped.length > 1 ? "are" : "is"} left out.`}
      </p>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 mt-4">
        {engines.map((e) => (
          <Tile key={e} engine={e} named={s.engines[e].named} of={s.engines[e].of} linked={cited[e] ?? 0} />
        ))}
      </div>
      {snip && (
        <figure className="mt-4 rounded-xl border border-violet-100 bg-violet-50/60 p-4">
          <blockquote className="text-sm text-slate-800 leading-relaxed break-words">“{plain(snip.text)}”</blockquote>
          <figcaption className="text-xs text-slate-500 mt-2 break-words">
            {LABEL[snip.e]}, asked “{snip.q}”
          </figcaption>
        </figure>
      )}
      {l.kind !== "weekly" && !noPlanTalk && (
        <p className="text-xs text-slate-500 mt-3">On the plan, every check (once every two weeks) is compared with this starting point.</p>
      )}
    </section>
  )
}

export function FirstLook({ site }: { site: SiteReport }) {
  const t = site.teaser!
  const s = t.summary
  return (
    <section className={card}>
      <p className={label}>First look</p>
      <div className="mt-3 flex items-baseline gap-2 flex-wrap">
        <span className="text-5xl font-extrabold tracking-tight text-violet-600 tabular-nums">{s.named}</span>
        <span className="text-xl font-bold text-slate-400">of {s.of} answers named you</span>
      </div>
      <p className="text-sm text-slate-600 mt-2">
        {t.rows.length} questions · {t.engines.map((e) => LABEL[e]).join(" and ")}, one ask each.
      </p>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 mt-4">
        {ENGINES.map((e) =>
          s.engines[e] ? (
            <Tile key={e} engine={e} named={s.engines[e].named} of={s.engines[e].of} />
          ) : (
            <Tile key={e} engine={e} asking={Boolean(site.pending)} />
          )
        )}
      </div>
    </section>
  )
}

// ── the weekly view ──────────────────────────────────────────────────────────────────────────

/** "5 questions × 1 ask": how a run was measured, shown where two runs do not compare. */
const basisLabel = (h: HistoryRun) => `${h.questions} questions × ${h.samples} ask${h.samples === 1 ? "" : "s"}`

/** Assistants that did not answer every question of a run. Their missing answers are out of its
 *  total, so a smaller "of" is a partial week, not a drop. */
const unchecked = (h: HistoryRun) => ENGINES.filter((e) => h.engines[e] && h.engines[e].of < h.questions)

/** The basis of the latest report: what the trend and the changes in the history are measured on. */
const latestBasis = (site: SiteReport) => site.history[site.history.length - 1]?.basis

/** Weekly checks measured the same way as the latest one, oldest first. */
function sameBasis(site: SiteReport) {
  const basis = latestBasis(site)
  return site.history.filter((h) => h.kind === "weekly" && h.basis === basis)
}

/** Day 0 measured on `basis`, where the trend starts: the day-0 report itself when it asked the same
 *  questions as often, else day 0 read on the shorter weekly basis, which the VM keeps with the first
 *  weekly check of that basis (summary.previous). `id` opens the day-0 report either way. `partial`
 *  is the History row's test (an assistant that could not answer every question), so the bar and the
 *  row agree; day 0 read the weekly way keeps only its counts, so it cannot say and is not marked. */
function dayZero(history: HistoryRun[], basis: string | undefined) {
  const days0 = history.filter((h) => h.kind === "baseline")
  const same = days0.filter((h) => h.basis === basis).pop()
  if (same)
    return { id: same.id as string | undefined, at: same.finishedAt, named: same.named, of: same.of, engines: same.engines, partial: unchecked(same).length > 0 }
  const first = history.find((h) => h.kind === "weekly" && h.basis === basis && h.previous?.kind === "baseline")
  if (!first?.previous) return null
  const day0 = days0[days0.length - 1]
  const at = first.previous.finishedAt ?? day0?.finishedAt
  if (!at) return null
  return { id: day0?.id, at, named: first.previous.named, of: first.previous.of, engines: undefined, partial: false }
}

export function WeeklyHero({
  site,
  onShowBaseline,
  onOpenRun,
  readOnly,
}: {
  site: SiteReport
  onShowBaseline?: () => void
  /** Opens the report of a bar, as a row of the history does. */
  onOpenRun?: (id: string) => void
  readOnly?: boolean
}) {
  const l = site.latest!
  const s = l.summary
  const weeks = sameBasis(site)
  const last4 = weeks.slice(-4)
  const avg = last4.length === 4 ? last4.reduce((n, w) => n + w.named, 0) / 4 : null
  const prev8 = weeks.slice(-8, -4)
  const avgPrev = prev8.length === 4 ? prev8.reduce((n, w) => n + w.named, 0) / 4 : null
  const avgTone = avg !== null && avgPrev !== null && weeks.length >= 8 ? (avg > avgPrev ? "bg-green-50 text-green-800" : avg < avgPrev ? "bg-amber-50 text-amber-800" : "") : ""
  const prev = s.previous
  // The trend: day 0 measured the same way first, when there is one, then every check of that basis, as
  // a line up to day 90 (charts.tsx GrowthChart). A point opens its report, as a row of the history does.
  const day0 = dayZero(site.history, latestBasis(site))
  const points: GrowthPoint[] = [
    ...(day0 ? [{ id: day0.id, at: day0.at, label: "Day 0", named: day0.named, of: day0.of, engines: day0.engines, partial: day0.partial }] : []),
    ...weeks.map((w) => ({ id: w.id as string | undefined, at: w.finishedAt, named: w.named, of: w.of, engines: w.engines, partial: unchecked(w).length > 0 })),
  ]
  const engines = ENGINES.filter((e) => s.engines[e])
  // This week's check asks fewer questions than day 0: say how short. The day-0 report opens from here.
  const short = !readOnly && fullReport(site) !== l
  return (
    <section data-attention="report-latest" className={card}>
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <p className={label}>Latest check</p>
        <span className="text-[11px] font-semibold text-slate-600 bg-[#f8f7f6] rounded-full px-2.5 py-1">Regular check · {fmtDate(l.finishedAt)}</span>
      </div>
      <div className="mt-3 flex items-baseline gap-2 flex-wrap">
        <span className="text-5xl sm:text-6xl font-extrabold tracking-tight text-violet-600 tabular-nums">{s.named}</span>
        <span className="text-xl font-bold text-slate-400">of {s.of} answers named you in this check</span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {prev && (
          <span className="text-xs font-semibold text-slate-700 bg-[#f8f7f6] rounded-full px-3 py-1.5">
            {prev.kind === "baseline" ? "Day 0, same questions" : "Previous check"}: {prev.named}
          </span>
        )}
        {avg !== null && (
          <span className={`text-xs font-semibold rounded-full px-3 py-1.5 ${avgTone || "bg-[#f8f7f6] text-slate-700"}`}>
            4-check average: {avg.toFixed(1).replace(/\.0$/, "")}
          </span>
        )}
      </div>
      <GrowthChart
        points={points}
        engines={engines}
        labels={LABEL}
        dayZero={Boolean(day0)}
        upcoming={!readOnly}
        guarantee={readOnly || site.plan === "paid"}
        onOpen={onOpenRun}
      />
      <p className="text-xs text-slate-500 mt-3 leading-relaxed">
        One check is noise: answers vary between asks. The 4-check average is the signal.
        {weeks.length < 4 && ` Trend appears after 4 checks (${weeks.length} of 4).`}
      </p>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 mt-4">
        {engines.map((e) => (
          <Tile key={e} engine={e} named={s.engines[e].named} of={s.engines[e].of} />
        ))}
      </div>
      {(short || onShowBaseline) && (
        <p className="text-xs text-slate-500 mt-3">
          {short && `This check: ${l.rows.length} questions × ${engines.length} assistants, ${l.samples} ask${l.samples === 1 ? "" : "s"} each. `}
          {onShowBaseline && (
            <button type="button" onClick={onShowBaseline} className="text-violet-700 font-semibold hover:underline">
              View day-0 report
            </button>
          )}
        </p>
      )}
    </section>
  )
}

export function WhatChanged({ changes, title = "What changed since the last check" }: { changes: Change[]; title?: string }) {
  const list = changes.slice(0, 5)
  return (
    <section data-attention="report-changes" className={card}>
      <h2 className="font-bold text-lg">{title}</h2>
      {list.length === 0 ? (
        <p className="text-sm text-slate-600 mt-3">No changes since the last check.</p>
      ) : (
        <ul className="mt-3 space-y-2.5">
          {list.map((c, i) => (
            <li key={i} className="flex gap-3 text-sm leading-snug">
              <span
                className={`shrink-0 mt-0.5 w-5 h-5 rounded-full text-[11px] font-bold flex items-center justify-center ${
                  c.type === "new" ? "bg-violet-100 text-violet-700" : c.type === "lost" ? "bg-slate-100 text-slate-600" : "bg-slate-100 text-slate-600"
                }`}
              >
                {c.type === "new" ? "+" : c.type === "lost" ? "−" : "•"}
              </span>
              <span>
                {c.type === "new" ? (
                  <>
                    <b>New:</b> {LABEL[c.engine]} named you for “{c.q}”
                  </>
                ) : c.type === "lost" ? (
                  <>
                    <b>Lost:</b> {LABEL[c.engine]} no longer names you for “{c.q}”
                  </>
                ) : (
                  <>
                    <b>New name instead of you:</b> {c.name} ({c.count})
                  </>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

// ── who is named instead ──────────────────────────────────────────────────────────────────────

export function NamedInstead({ summary, you, firstLook }: { summary: Summary; you: string; firstLook?: boolean }) {
  const m = useT(visibilityNamed)
  const top = summary.named_instead.slice(0, 8)
  const max = Math.max(summary.named, ...top.map((r) => r.count), 1)
  return (
    <section data-attention="report-named" className={`${card} min-w-0`}>
      <h2 className="font-bold text-lg">{m.title(!!firstLook)}</h2>
      <p className="text-xs text-slate-500 mt-1 leading-relaxed">{m.intro(summary.of)}</p>
      {top.length === 0 ? (
        <p className="text-sm text-slate-600 mt-4">{m.none}</p>
      ) : (
        <ul className="mt-4 space-y-3">
          <li>
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="min-w-0 font-bold text-violet-700 truncate">
                {m.you} · {you}
              </span>
              <span className="shrink-0 font-bold text-violet-700 tabular-nums">{summary.named}</span>
            </div>
            <div className="mt-1 h-2 rounded-full bg-violet-50 overflow-hidden">
              <div className="h-full bg-violet-600 rounded-full" style={{ width: `${(summary.named / max) * 100}%` }} />
            </div>
          </li>
          {top.map((r) => (
            <li key={r.name}>
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="min-w-0 font-medium truncate">{r.name}</span>
                <span className="shrink-0 font-semibold text-slate-600 tabular-nums">{r.count}</span>
              </div>
              <div className="mt-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full bg-slate-400 rounded-full" style={{ width: `${(r.count / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

// ── which sites the assistants rely on ────────────────────────────────────────────────────────

// What each kind of quoted site is. What we do about the ones that matter is in "Your plan".
const TYPE: Record<string, { tag: string; what: string }> = {
  directory: { tag: "Directory & reviews", what: "A directory with reviews: the assistants read the profiles here." },
  competitor: { tag: "Competitor", what: "A competitor answering your buyers' question on its own site." },
  roundup: { tag: "Media & guides", what: "An article or guide that lists providers." },
  news: { tag: "News & media", what: "A news site the assistants quote." },
  marketplace: { tag: "Marketplace", what: "A marketplace: the assistants read the listings here." },
  community: { tag: "Community", what: "Discussions the assistants read." },
  video: { tag: "Video", what: "A video that answers these questions." },
  official: { tag: "Official", what: "An authority, not a rival." },
  reference: { tag: "Reference", what: "A reference work." },
}

export function Sources({ summary }: { summary: Summary }) {
  const list = (summary.sources ?? []).slice(0, 10)
  const own = summary.own_cited ?? 0
  return (
    <section data-attention="report-sources" className={`${card} min-w-0`}>
      <h2 className="font-bold text-lg">Sites the assistants rely on</h2>
      <p className="text-xs text-slate-500 mt-1">Cited as sources for your questions: what the assistants read before they answer.</p>
      <div className={`mt-4 rounded-xl px-4 py-3 text-sm font-semibold ${own ? "bg-violet-50 text-violet-800" : "bg-[#f8f7f6] text-slate-700"}`}>
        {own ? `Your site: cited in ${own} answer${own === 1 ? "" : "s"}` : "Your site isn't cited yet."}
      </div>
      {list.length === 0 ? (
        <p className="text-sm text-slate-600 mt-4">The assistants cited no sources for these questions.</p>
      ) : (
        <ul className="mt-3 divide-y divide-black/[0.06]">
          {list.map((s) => (
            <li key={s.domain} className="py-2.5">
              <div className="flex items-center justify-between gap-3">
                {/* On a phone a long domain and its tag wrap onto two lines instead of widening the card. */}
                <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
                  <a href={`https://${s.domain}`} target="_blank" rel="noopener noreferrer nofollow" className="max-w-full text-sm font-semibold truncate hover:text-violet-700">
                    {s.domain}
                  </a>
                  {TYPE[s.type] && (
                    <span className="shrink-0 text-[10px] font-bold uppercase tracking-wide text-slate-500 bg-[#f8f7f6] rounded-full px-2 py-0.5">
                      {TYPE[s.type].tag}
                    </span>
                  )}
                </span>
                <span className="shrink-0 text-xs font-semibold text-slate-600 tabular-nums">
                  {s.count} answer{s.count === 1 ? "" : "s"}
                </span>
              </div>
              {TYPE[s.type] && <p className="text-xs text-slate-500 mt-0.5 break-words">{TYPE[s.type].what}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

// ── share of voice ────────────────────────────────────────────────────────────────────────────

/** How the assistants' mentions split between the site and the businesses they name instead, overall and
 *  per assistant (geo_check/sov.py, stored when the report is done; nothing is asked again). Counts, as on
 *  every card: a bar's length shows the share, the screen never prints a percentage. The site counts by its
 *  name in the text only, so this can be lower than the headline's "answers named you" (a link alone counts
 *  there); the card says by how many. The rivals' own totals stay on "Named instead of you" (`named`, the
 *  same report's summary.named_instead, drawn next to this card): here the first five are summed, and per
 *  assistant only the most named one is shown. sov.py groups the spellings as that list does and keeps its
 *  names and counts; the names are shown only when the five are the list's first five with the same counts,
 *  so a list changed by hand after the row was stored never reads against this card (then one grey part,
 *  all the other businesses). Translated (visibilityVoice): the sample report reads its page's language, the
 *  cabinet English. Without a stored row the card is not drawn. "N of M named more often than you" sets
 *  the businesses against "You" on that list (summary.named, a link alone counts), not against the share
 *  above it: a business the list ranks at or below "You" is never called more often named (sov.py v4). */
export function ShareOfVoice({
  voice,
  engines,
  you,
  named,
}: {
  voice?: Voice | null
  engines: string[]
  you: string
  named: Summary["named_instead"]
}) {
  const m = useT(visibilityVoice)
  if (!voice?.all || !voice.engines || !(voice.all.mentions > 0)) return null
  const a = voice.all
  const five = (voice.rivals ?? []).slice(0, 5)
  const agree =
    voice.aligned !== false && five.length > 0 && five.every((r, i) => named?.[i]?.name === r.name && named[i].count === r.count)
  const top = agree ? five : []
  const topSum = top.reduce((n, r) => n + r.count, 0)
  const rest = Math.max(0, a.mentions - a.you - topSum)
  const others = Math.max(0, a.brands - top.length)
  const width = (n: number, of: number) => ({ width: `${of > 0 ? (n / of) * 100 : 0}%` })
  const cols = ENGINES.filter((e) => engines.includes(e) && (voice.engines[e]?.pairs ?? 0) > 0)
  return (
    <section data-attention="report-voice" className={`${card} min-w-0`}>
      <h2 className="font-bold text-lg">{m.title}</h2>
      <p className="text-xs text-slate-500 mt-1 leading-relaxed">{m.intro}</p>
      <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="min-w-0">
          <p className="font-bold text-violet-700 tabular-nums">{m.youOf(a.you, a.mentions)}</p>
          {a.link_only > 0 && <p className="text-xs text-slate-500 mt-0.5">{m.linkOnly(a.link_only)}</p>}
          <p className="text-sm text-slate-600 mt-0.5">{a.you > 0 ? m.ahead(a.ahead, a.brands) : m.notYet(a.brands)}</p>
          <div className="mt-3 flex h-3 rounded-full bg-slate-100 overflow-hidden" aria-hidden>
            <div className="bg-violet-600" style={width(a.you, a.mentions)} />
            <div className="bg-slate-500" style={width(topSum, a.mentions)} />
            <div className="bg-slate-300" style={width(rest, a.mentions)} />
          </div>
          <ul className="mt-3 space-y-2 text-sm">
            <li className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 min-w-0">
                <span className="shrink-0 w-2.5 h-2.5 rounded-sm bg-violet-600" />
                <span className="font-bold text-violet-700 truncate">
                  {m.you} · {you}
                </span>
              </span>
              <span className="shrink-0 font-bold text-violet-700 tabular-nums">{a.you}</span>
            </li>
            {top.length > 0 && (
              <li className="flex items-start justify-between gap-3">
                <span className="flex items-start gap-2 min-w-0">
                  <span className="shrink-0 mt-1.5 w-2.5 h-2.5 rounded-sm bg-slate-500" />
                  <span className="min-w-0">
                    <span className="font-medium">{m.top(top.length)}</span>
                    <span className="block text-xs text-slate-500 break-words">{top.map((r) => r.name).join(", ")}</span>
                  </span>
                </span>
                <span className="shrink-0 font-semibold text-slate-600 tabular-nums">{topSum}</span>
              </li>
            )}
            {others > 0 && (
              <li className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 min-w-0">
                  <span className="shrink-0 w-2.5 h-2.5 rounded-sm bg-slate-300" />
                  <span className="font-medium truncate">{m.rest(others)}</span>
                </span>
                <span className="shrink-0 font-semibold text-slate-600 tabular-nums">{rest}</span>
              </li>
            )}
          </ul>
        </div>
        {cols.length > 0 && (
          <div className="min-w-0">
            <h3 className={label}>{m.byAssistant}</h3>
            <ul className="mt-2 space-y-3">
              {cols.map((e) => {
                const v = voice.engines[e]
                const lead = agree ? v.top?.[0] : undefined
                return (
                  <li key={e}>
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="flex items-center gap-1.5 font-semibold min-w-0">
                        <EngineMark engine={e} className="w-4 h-4 shrink-0" />
                        {LABEL[e] ?? e}
                      </span>
                      <span className="shrink-0 text-xs text-slate-500 tabular-nums">{m.mentions(v.mentions)}</span>
                    </div>
                    <div className="mt-1 flex h-2 rounded-full bg-slate-100 overflow-hidden" aria-hidden>
                      <div className="bg-violet-600" style={width(v.you, v.mentions)} />
                      {lead && <div className="bg-slate-400" style={width(lead.count, v.mentions)} />}
                    </div>
                    <p className="mt-1 text-xs flex flex-wrap gap-x-3 gap-y-0.5">
                      <span className="font-semibold text-violet-700 tabular-nums">{m.youCount(v.you)}</span>
                      {lead && (
                        <span className="min-w-0 text-slate-600 break-words">
                          {m.mostNamed(lead.name)} · <span className="tabular-nums">{lead.count}</span>
                        </span>
                      )}
                    </p>
                  </li>
                )
              })}
            </ul>
          </div>
        )}
      </div>
      <p className="mt-5 text-xs text-slate-500 leading-relaxed">
        <b className="font-semibold text-slate-600">{m.howTitle}</b> {m.how}
      </p>
      {voice.tone && voice.tone.read > 0 && <VoiceTone tone={voice.tone} />}
    </section>
  )
}

const TONE_ORDER: ToneKind[] = ["recommended", "neutral", "caveat", "negative", "unsure"]
const TONE_COLOR: Record<ToneKind, string> = {
  recommended: "bg-emerald-600",
  neutral: "bg-slate-400",
  caveat: "bg-amber-500",
  negative: "bg-red-600",
  unsure: "bg-slate-200",
}

/** Part of the share-of-voice card: how the answers whose text names the site present it, counted per tone
 *  (geo_check/tone.py: a model reads each of them), and up to 3 quotes copied from the answers with the
 *  assistant and the question, what holds something against the site first (lib/geo-report.ts toneOf). The
 *  quotes stay in the answers' language; every label is translated (visibilityVoice). Each tone has its
 *  name next to its colour, so the colour never carries it alone. */
function VoiceTone({ tone }: { tone: VoiceToneData }) {
  const m = useT(visibilityVoice)
  const shown = TONE_ORDER.filter((k) => (tone.counts[k] ?? 0) > 0)
  const width = (n: number) => ({ width: `${(n / tone.read) * 100}%` })
  return (
    <div data-attention="report-tone" className="mt-6 pt-5 border-t border-black/5">
      <h3 className={label}>{m.toneTitle}</h3>
      <p className="text-xs text-slate-500 mt-1 leading-relaxed">{m.toneIntro(tone.read)}</p>
      <div className="mt-3 flex h-3 rounded-full bg-slate-100 overflow-hidden" aria-hidden>
        {shown.map((k) => (
          <div key={k} className={TONE_COLOR[k]} style={width(tone.counts[k])} />
        ))}
      </div>
      <ul className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-sm">
        {shown.map((k) => (
          <li key={k} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 min-w-0">
              <span className={`shrink-0 w-2.5 h-2.5 rounded-sm ${TONE_COLOR[k]}`} />
              <span className="truncate">{m.tones[k]}</span>
            </span>
            <span className="shrink-0 font-semibold text-slate-600 tabular-nums">{tone.counts[k]}</span>
          </li>
        ))}
      </ul>
      {tone.examples.length > 0 && (
        <ul className="mt-4 space-y-2">
          {tone.examples.map((x, i) => (
            <li key={i} className="rounded-xl bg-[#f8f7f6] p-3 min-w-0">
              <p className="text-sm leading-relaxed break-words">{m.quote(x.quote)}</p>
              <p className="mt-1.5 text-xs text-slate-500 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                <span className="flex items-center gap-1.5 font-semibold text-slate-600">
                  <span className={`shrink-0 w-2 h-2 rounded-sm ${TONE_COLOR[x.tone] ?? "bg-slate-300"}`} />
                  {m.tones[x.tone] ?? x.tone}
                </span>
                <span className="flex items-center gap-1">
                  <EngineMark engine={x.engine} className="w-3.5 h-3.5 shrink-0" />
                  {LABEL[x.engine] ?? x.engine}
                </span>
                {x.question && <span className="min-w-0 break-words">{x.question}</span>}
              </p>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-xs text-slate-500 leading-relaxed">{m.toneHow}</p>
    </div>
  )
}

// ── where you're named: questions x assistants ────────────────────────────────────────────────

function LinkMark() {
  return (
    <svg viewBox="0 0 16 16" className="absolute -right-1.5 -top-1.5 w-3 h-3 text-emerald-600 bg-white rounded-full" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M6.5 9.5l3-3M7 4.5l1-1a2.5 2.5 0 013.5 3.5l-1 1M9 11.5l-1 1A2.5 2.5 0 014.5 9l1-1" strokeLinecap="round" />
    </svg>
  )
}

function Dot({ a }: { a?: EngineAnswer }) {
  if (!a || a.samples === 0) return <span title="Not checked" className="block w-4 h-4 rounded-full border-2 border-dashed border-slate-300" />
  if (a.named === 0) return <span title="Not named" className="block w-4 h-4 rounded-full border-2 border-slate-300" />
  const share = a.named / a.samples
  const shade = share >= 0.99 ? "bg-violet-700" : share >= 0.5 ? "bg-violet-500" : "bg-violet-300"
  return (
    <span title={`Named in ${a.named} of ${a.samples}`} className={`relative block w-4 h-4 rounded-full ${shade}`}>
      {a.cited > 0 && <LinkMark />}
    </span>
  )
}

const GROUPS = [
  { from: 0, to: 8, title: "Finding a provider" },
  { from: 8, to: 16, title: "Before choosing: costs and risks" },
  { from: 16, to: 20, title: "Deciding: comparisons" },
]

function Drawer({ row, engines, samples, asked, onClose }: { row: Row; engines: string[]; samples: number; asked?: string; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose()
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onClose])
  return (
    <div className="fixed inset-0 z-50">
      <button type="button" aria-label="Close" className="absolute inset-0 bg-black/25" onClick={onClose} />
      <aside className="absolute right-0 top-0 bottom-0 w-full sm:w-[480px] bg-white shadow-2xl overflow-y-auto">
        <div className="sticky top-0 bg-white/95 backdrop-blur px-5 py-4 border-b border-black/5 flex items-start justify-between gap-3">
          <p className="font-bold leading-snug">{row.q}</p>
          <button type="button" onClick={onClose} aria-label="Close" className="text-2xl leading-none text-slate-400 hover:text-slate-700 -mt-1">
            ×
          </button>
        </div>
        <div className="p-5 space-y-3">
          {engines.map((e) => {
            const a = row.engines?.[e]
            if (!a) return null
            return (
              <div key={e} className="rounded-xl bg-[#f8f7f6] p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold">{LABEL[e]}</span>
                  <span className="text-xs text-slate-600">
                    {a.samples === 0
                      ? "Couldn't check"
                      : a.named
                        ? `Named in ${a.named} of ${a.samples} ask${a.samples === 1 ? "" : "s"}${a.cited ? ` · linked your site ${a.cited}×` : ""}`
                        : `Not named in ${a.samples} ask${a.samples === 1 ? "" : "s"}`}
                  </span>
                </div>
                {a.snippet && <p className="text-sm text-slate-700 mt-2 leading-relaxed break-words">“{plain(a.snippet)}”</p>}
                {a.named_instead.length > 0 && (
                  <div className="mt-2.5">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-1">{a.named ? "Also named" : "Named instead"}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {a.named_instead.map((n) => (
                        <span key={n} className="text-xs bg-white border border-black/10 rounded-full px-2.5 py-1">
                          {n}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {a.sources.length > 0 && (
                  <div className="mt-2.5">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-1">Sources</p>
                    <div className="flex flex-wrap gap-1.5">
                      {a.sources.map((d) => (
                        <span key={d} className="text-xs text-slate-600 bg-white border border-black/10 rounded-full px-2.5 py-1">
                          {d}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )
          })}
          <p className="text-xs text-slate-500">
            {asked ? `Asked ${fmtDate(asked)}, ` : ""}web search on{samples > 1 ? `, ${samples} asks per assistant` : ""}.
          </p>
        </div>
      </aside>
    </div>
  )
}

export function WhereNamed({
  rows,
  engines,
  samples,
  asked,
  title = "Where you're named",
}: {
  rows: Row[]
  engines: string[]
  samples: number
  asked?: string
  title?: string
}) {
  const [openRow, setOpenRow] = useState<Row | null>(null)
  const grouped = rows.length === 20
  const groups = grouped ? GROUPS.map((g) => ({ ...g, rows: rows.slice(g.from, g.to) })) : [{ from: 0, to: rows.length, title: "", rows }]
  const [open, setOpen] = useState<Record<number, boolean>>({ 0: true })
  const cols = ENGINES.filter((e) => engines.includes(e))

  return (
    <section data-attention="report-questions" className={card}>
      <h2 className="font-bold text-lg">{title}</h2>
      <p className="text-xs text-slate-500 mt-1 leading-relaxed">
        {samples > 1 ? `Darker dot = named in more of the ${samples} asks.` : "Filled dot = named."} Link mark = linked your site. Tap a
        question for the answers.
      </p>
      <div className="flex items-center gap-4 text-[11px] text-slate-500 mt-2">
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-violet-600" /> named</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full border-2 border-slate-300" /> not named</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full border-2 border-dashed border-slate-300" /> not checked</span>
      </div>

      <div className="mt-4 sticky top-14 lg:top-0 z-10 bg-white/95 backdrop-blur flex justify-end py-1.5 border-b border-black/5">
        <div className="flex gap-0">
          {cols.map((e) => (
            <span key={e} title={LABEL[e]} className="w-11 sm:w-20 flex flex-col items-center gap-0.5 text-slate-600">
              <EngineMark engine={e} />
              <span className="hidden sm:block text-[10px] font-semibold">{LABEL[e]}</span>
            </span>
          ))}
        </div>
      </div>

      {groups.map((g, gi) => {
        const pairs = g.rows.reduce((n, r) => n + cols.filter((e) => (r.engines?.[e]?.samples ?? 0) > 0).length, 0)
        const named = g.rows.reduce((n, r) => n + cols.filter((e) => (r.engines?.[e]?.named ?? 0) > 0).length, 0)
        const isOpen = !grouped || open[gi]
        return (
          <div key={gi} className="mt-2">
            {grouped && (
              // The count is labelled, so a closed group that names you nowhere reads as a result, not as empty.
              <button
                type="button"
                onClick={() => setOpen((o) => ({ ...o, [gi]: !o[gi] }))}
                className="w-full flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5 sm:gap-3 py-2.5 text-left text-sm font-semibold"
                aria-expanded={isOpen}
              >
                <span>
                  {isOpen ? "▾" : "▸"} {g.title}
                </span>
                <span className="pl-4 sm:pl-0 text-xs sm:text-sm text-slate-500 font-medium tabular-nums">
                  {g.rows.length} question{g.rows.length === 1 ? "" : "s"} · named in {named} of {pairs} answer{pairs === 1 ? "" : "s"}
                </span>
              </button>
            )}
            {isOpen && (
              <ul className="divide-y divide-black/[0.05]">
                {g.rows.map((r, i) => {
                  const instead = cols.flatMap((e) => r.engines?.[e]?.named_instead ?? []).filter((n, k, arr) => arr.indexOf(n) === k)
                  return (
                    <li key={i}>
                      <button
                        type="button"
                        onClick={() => setOpenRow(r)}
                        className="w-full text-left py-3 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 hover:bg-[#f8f7f6] rounded-lg px-1"
                      >
                        <span className="flex-1 min-w-0">
                          <span className="text-sm leading-snug line-clamp-2">{r.q}</span>
                          {instead.length > 0 && (
                            <span className="hidden lg:block text-xs text-slate-500 mt-0.5 truncate">Named instead: {instead.slice(0, 2).join(", ")}</span>
                          )}
                        </span>
                        <span className="flex self-end sm:self-auto">
                          {cols.map((e) => (
                            <span key={e} className="w-11 sm:w-20 flex justify-center">
                              <Dot a={r.engines?.[e]} />
                            </span>
                          ))}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        )
      })}
      {openRow && <Drawer row={openRow} engines={cols} samples={samples} asked={asked} onClose={() => setOpenRow(null)} />}
    </section>
  )
}

// ── can the crawlers read the site ────────────────────────────────────────────────────────────

const BOT_OWNER: Record<string, string> = {
  GPTBot: "OpenAI's crawler",
  "OAI-SearchBot": "ChatGPT search",
  "ChatGPT-User": "ChatGPT opening a page for an answer",
  ClaudeBot: "Anthropic's crawler",
  PerplexityBot: "Perplexity's crawler",
  Bingbot: "Bing, read by ChatGPT search",
}

/** The bots that can't open the site: Disallow: / for them in robots.txt, or an answer other than 200 when we
 *  visited under their name. A host's own filter (hostFilter) answers our test, not the crawler, so it is left out.
 *  Empty = "AI crawlers can open your pages: yes" (GEO 12, 10.12.2026). */
export function closedTo(audit: Audit): string[] {
  const out = new Set<string>()
  for (const b of audit.robots.bots) if (b.verdict === "blocked") out.add(b.bot)
  for (const l of audit.liveFetch) if (!l.hostFilter && l.status !== 200) out.add(l.bot)
  return [...out]
}

export function Crawlers({ audit }: { audit: Audit | "failed" | undefined }) {
  return (
    <section data-attention="report-crawlers" className={card}>
      <h2 className="font-bold text-lg">Can AI crawlers read your site?</h2>
      {audit === undefined ? (
        <div className="mt-4 space-y-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-10 rounded-xl bg-[#f8f7f6] animate-pulse" />
          ))}
        </div>
      ) : audit === "failed" ? (
        <p className="text-sm text-slate-600 mt-3">We couldn&apos;t run the crawler check just now. It runs again next time you open this page.</p>
      ) : audit.unreachable ? (
        <p className="text-sm text-red-700 mt-3">
          Your site refused us as a browser and as six crawlers. That is almost always bot protection, and it stops the AI
          crawlers the same way.
        </p>
      ) : (
        <>
        {(() => {
          const closed = closedTo(audit)
          return (
            <p data-attention="report-crawlers-open" className={`mt-3 text-sm font-semibold ${closed.length ? "text-red-700" : "text-green-700"}`}>
              AI crawlers can open your pages: {closed.length ? `no, not ${closed.join(", ")}` : "yes"}
            </p>
          )
        })()}
        {/* Full width on the page: the crawlers and the numbers side by side on a wide screen. */}
        <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-x-8 gap-y-4 items-start">
          <ul className="space-y-2">
            {audit.robots.bots.map((b) => {
              const live = audit.liveFetch.find((l) => l.bot === b.bot)
              const bad = b.verdict === "blocked" || live?.blocked
              const text =
                b.verdict === "blocked"
                  ? "Blocked in robots.txt"
                  : live?.blocked
                    ? `Blocked when we visited (HTTP ${live.status})`
                    : b.verdict === "allowed"
                      ? "Allowed"
                      : "Allowed by the general rule"
              return (
                <li key={b.bot} className="flex items-center justify-between gap-3 rounded-xl bg-[#f8f7f6] px-3.5 py-2.5">
                  <span className="text-sm min-w-0">
                    <span className="font-semibold">{b.bot}</span>
                    <span className="text-slate-500"> · {BOT_OWNER[b.bot] ?? "crawler"}</span>
                  </span>
                  <span
                    className={`shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-full border ${
                      bad ? "text-red-700 bg-red-50 border-red-200" : "text-green-700 bg-green-50 border-green-200"
                    }`}
                  >
                    {text}
                  </span>
                </li>
              )
            })}
            {audit.liveFetch.some((l) => l.hostFilter) && (
              <li className="px-1 text-xs text-slate-500 leading-relaxed">
                Your host&apos;s filter answered our test visits under these crawlers&apos; names with HTTP{" "}
                {audit.liveFetch.find((l) => l.hostFilter)?.status}. That shows how it treats our test, not what the real crawlers get, so it
                isn&apos;t counted as a block.
              </li>
            )}
          </ul>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
            {audit.surface.read === false ? (
              <>
                <dt className="text-slate-500">Pages in your sitemap</dt>
                <dd className="font-semibold text-right text-slate-500">Not read in this check</dd>
                <dt className="text-slate-500">Pages that answer a question</dt>
                <dd className="font-semibold text-right text-slate-500">Not read in this check</dd>
              </>
            ) : (
              <>
                <dt className="text-slate-500">Pages in your sitemap</dt>
                <dd className="font-semibold text-right tabular-nums">
                  {audit.surface.sitemapKind === "none" ? "No sitemap" : `${audit.surface.isFloor ? "≥" : ""}${audit.surface.urlCount.toLocaleString()}`}
                </dd>
                <dt className="text-slate-500">Pages that answer a question</dt>
                {/* Recognised from the address alone, so none recognised is not none there. */}
                <dd className="font-semibold text-right tabular-nums">{audit.surface.answerPages ? audit.surface.answerPages.toLocaleString() : "None by their address"}</dd>
              </>
            )}
            {audit.pageRead === false ? (
              <>
                <dt className="text-slate-500">Words readable without JavaScript</dt>
                <dd className="font-semibold text-right text-slate-500">Not read in this check</dd>
                <dt className="text-slate-500">Structured data</dt>
                <dd className="font-semibold text-right text-slate-500">Not read in this check</dd>
              </>
            ) : (
              <>
                <dt className="text-slate-500">Words readable without JavaScript</dt>
                <dd className={`font-semibold text-right tabular-nums ${audit.serverRenderedWords < 200 ? "text-red-600" : ""}`}>
                  {audit.serverRenderedWords.toLocaleString()}
                </dd>
                <dt className="text-slate-500">Structured data</dt>
                <dd className="font-semibold text-right">{audit.structuredData.count ? audit.structuredData.types.slice(0, 2).join(", ") || "Yes" : "None"}</dd>
              </>
            )}
            <dt className="text-slate-500">llms.txt (optional)</dt>
            <dd className="font-semibold text-right">{audit.llmsTxt ? "Yes" : "No"}</dd>
          </dl>
        </div>
        </>
      )}
    </section>
  )
}

// ── your plan ─────────────────────────────────────────────────────────────────────────────────

/** One step of the plan: what we do, why (the evidence from the report or the crawler check) and
 *  what it should change. Never how to do it yourself. */
export interface Step {
  id: string
  /** fix: crawler access and indexing; write: an article we publish; place: a site the assistants quote. */
  kind: "fix" | "write" | "place"
  tag: string
  title: string
  /** What we do. */
  we: string
  /** The evidence: who was named instead, what is broken. */
  why: string
  /** What it should change and where that shows. Never a promise of being named. */
  change: string
  /** Only what needs the owner's own login or approval. */
  you?: string
  optional?: boolean
  /** An article step: the day-0 question it answers, word for word (its article is linked by it). */
  q?: string
}

const andList = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`)
const answers = (n: number) => `${n} answer${n === 1 ? "" : "s"}`

/** Answers (question x assistant) that cite a domain, and how many of them name the business. */
function citing(rows: Row[], domain: string) {
  let n = 0
  let named = 0
  for (const r of rows)
    for (const a of Object.values(r.engines ?? {}))
      if ((a.sources ?? []).includes(domain)) {
        n++
        if (a.named > 0) named++
      }
  return { n, named }
}

const ARTICLE_YOU = "Nothing to do. You see every article 2 days before it goes live, and can edit or stop it."
/** A WordPress site that takes drafts (site.work.draft): nothing goes live without its owner. */
const DRAFT_ARTICLE_YOU = "Each article reaches your WordPress as a draft on its date. It goes live when you publish it."
const HOSTING_YOU = "Access to your hosting or CDN settings, or a word to your developer."
const ADMIN_YOU = "Access to your site's admin, or a word to your developer."
const DEVELOPER_YOU = "A word to your developer."

/** "We research and write ... and publish ...", as a site's articles really reach it. */
const articleWe = (site: SiteReport) =>
  site.work?.draft ? "We research and write the article and send it to your WordPress as a draft." : "We research and write the article, and publish it on your site."

// The app stores: nothing there is "claimed". A listing is the app owner's own; a business without an app
// has none, so for it the store is no place at all (its next directory or marketplace is).
const STORE_HOST = new Set(["apps.apple.com", "itunes.apple.com", "play.google.com", "apps.microsoft.com", "chromewebstore.google.com"])
export const isStoreHost = (domain: string) => STORE_HOST.has(domain)
export const STORE_YOU = "Nothing to claim, the listing is yours: you put our text in from your own store account when it suits you."
export const hasApp = (site: SiteReport) => /\b(apps?|iphone|ipad|android|ios)\b/i.test(site.offering ?? "")

/** A place step's evidence: where the assistants cited a site, and whether they named you there. A
 *  client's step stays from day 0 on, so it says when that was seen, in the past tense, as the Article
 *  steps do; the offer reads the latest report and speaks in the present. */
function seenIn(client: boolean, what: string, cited: string, named: string | null) {
  if (client) return `On day 0, ${what[0].toLowerCase()}${what.slice(1)} was cited in ${cited}${named ? `; you were named in ${named}` : ""}.`
  return `${what}: cited in ${cited}${named ? `; you're named in ${named}` : ""}.`
}

export function planSteps(site: SiteReport, audit: Audit | "failed" | undefined, client = false): Step[] {
  // Steps come from the fullest report, every one of them (the report is shown whole). A
  // client's plan is the day-0 report's, the one the work started from: a step stays when it starts
  // to work (its status says so) and the weekly checks never reshuffle it.
  const l = client ? (site.baseline ?? site.latest) : fullReport(site)
  if (!l) return []
  const s = l.summary
  const ok = audit && audit !== "failed" ? audit : null
  const crawlers: Step[] = []
  const tech: { ssr?: Step; sitemap?: Step; schema?: Step; llms?: Step } = {}
  // A client gives us access once, through the list on "Your website" (launch item "access"). A step asks
  // for it only while that list does: with access in order nothing is needed from them, and where it was
  // never asked for or was decided against (a hosted blog, a practice that works through its webmaster)
  // the most we ever need is their developer.
  const work = client ? site.work : null
  const access = work?.launch.access?.status
  const accessOpen = !work || (access !== undefined && access !== "ok" && access !== "fixed")
  const accessDone = access === "ok" || access === "fixed"
  const hostingYou = accessOpen ? HOSTING_YOU : DEVELOPER_YOU
  const adminYou = accessOpen ? ADMIN_YOU : accessDone ? undefined : DEVELOPER_YOU

  if (ok?.unreachable) {
    crawlers.push({
      id: "crawlers",
      kind: "fix",
      tag: "Fix",
      title: "Let AI crawlers past your bot protection",
      we: "We find what turns the crawlers away and fix it, with you or your developer.",
      why: "Your site gave our check no answer at all, neither as a browser nor as GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, PerplexityBot or Bingbot. That is usually bot protection (or the site was down at that moment), and bot protection stops AI crawlers the same way.",
      change: "The assistants' crawlers can read your pages again; the crawler check on this page shows it.",
      you: hostingYou,
    })
  } else if (ok) {
    const inRobots = ok.robots.bots.filter((b) => b.verdict === "blocked").map((b) => b.bot)
    const live = ok.liveFetch.filter((b) => b.blocked && !inRobots.includes(b.bot))
    const blocked = [...inRobots, ...live.map((b) => b.bot)].filter((b, i, arr) => arr.indexOf(b) === i)
    if (blocked.length) {
      const codes = [...new Set(live.map((b) => b.status))].map((c) => (c ? `HTTP ${c}` : "no answer"))
      const why = [
        inRobots.length ? `${andList(inRobots)} ${inRobots.length === 1 ? "is" : "are"} blocked in your robots.txt` : "",
        live.length ? `${inRobots.length ? "our" : "Our"} visit as ${andList(live.map((b) => b.bot))} got ${andList(codes)} from your server` : "",
      ].filter(Boolean)
      crawlers.push({
        id: "crawlers",
        kind: "fix",
        tag: "Fix",
        title: `Let ${andList(blocked)} in`,
        we: "We find the rule that turns them away and fix it, with you or your developer.",
        why: `${why.join("; ")}. While they are turned away, these assistants can't read your pages to quote them.`,
        change: `The crawler check on this page shows ${andList(blocked)} as allowed, so these assistants can read your pages.`,
        you: hostingYou,
      })
    }

    // A page the check could not read says nothing about the words on the site, or its markup.
    if (ok.pageRead !== false && ok.serverRenderedWords < 200)
      tech.ssr = {
        id: "ssr",
        kind: "fix",
        tag: "Fix",
        title: "Make your pages readable without JavaScript",
        we: "We work out with your developer how to serve the text in the page's HTML itself.",
        why: `Only ${ok.serverRenderedWords} words of the page we sampled reach crawlers in the raw HTML. The rest needs JavaScript, which AI crawlers often don't run.`,
        change: "Crawlers that don't run JavaScript get your text. The crawler check on this page should count well over 200 words.",
        you: accessOpen ? "A word to your developer, or access to your site builder." : DEVELOPER_YOU,
      }

    if (ok.surface.sitemapKind === "none" && ok.surface.read !== false)
      tech.sitemap = {
        id: "sitemap",
        kind: "fix",
        tag: "Fix",
        title: "Publish a sitemap",
        we: "We set up the sitemap and submit it to Google and Bing.",
        why: "It is one of the main ways crawlers find your pages, and we found none at /sitemap.xml or in your robots.txt.",
        change: "Crawlers and the search indexes the assistants use find all your pages; the crawler check on this page counts them.",
        you: accessOpen ? "Access to your site's admin, and to Google Search Console and Bing Webmaster Tools." : adminYou,
      }

    if (ok.pageRead !== false && ok.structuredData.count === 0)
      tech.schema = {
        id: "schema",
        kind: "fix",
        tag: "Fix",
        title: site.city ? "Add LocalBusiness and FAQ markup" : "Add Organization and FAQ markup",
        we: "We write the markup and add it to your pages.",
        why: "We found no structured data (JSON-LD) on the page we sampled. It helps at the margins: it states who you are, where, and what you offer in a form machines read without guessing.",
        change: "Machines read who you are and what you offer without guessing; the crawler check on this page lists the markup it finds.",
        you: adminYou,
      }

    if (!ok.llmsTxt)
      tech.llms = {
        id: "llms",
        kind: "fix",
        tag: "Fix",
        title: "Add an llms.txt file",
        we: "We write the file and put it on your site.",
        why: "We found none at /llms.txt. It is a proposed convention, not a standard, and there is little evidence the assistants rely on it yet. Cheap to add, so it comes last.",
        change: "The crawler check on this page shows llms.txt as Yes.",
        you: adminYou,
        optional: true,
      }
  }

  // Content gaps: questions where the assistants named others and nobody named you. Never a list
  // question ("Best app for ...", "Which agency ..."; lib/geo-list-question.ts): the assistants answer
  // those from reviews, directories and app stores, the places the steps below cover, not from an
  // article of yours. seed-geo and the publisher's guard leave them out the same way.
  const listed = listQuestions(l.rows.map((r) => r.q), site.generatedQuestions)
  const gaps = l.rows
    .map((r, i) => {
      const eng = r.engines
      if (!eng || listed[i]) return null
      const checked = ENGINES.filter((e) => (eng[e]?.samples ?? 0) > 0)
      if (!checked.length || checked.some((e) => eng[e].named > 0)) return null
      const others = checked.filter((e) => (eng[e].named_instead ?? []).length > 0)
      // No one named for it: no gap, unless its article is already on its way, which the step tracks.
      if (!others.length && !work?.articles[r.q]) return null
      const tally = new Map<string, { name: string; n: number }>()
      for (const e of others)
        for (const name of new Set(eng[e].named_instead)) {
          const k = name.toLowerCase()
          const t = tally.get(k) ?? { name, n: 0 }
          t.n++
          tally.set(k, t)
        }
      const names = [...tally.values()].sort((a, b) => b.n - a.n).map((t) => t.name)
      return { q: r.q, i, checked: checked.length, others, names }
    })
    .filter((g): g is NonNullable<typeof g> => g !== null)
    .sort((a, b) => b.others.length - a.others.length || b.names.length - a.names.length || a.i - b.i)
  const used = new Set(gaps.map((g) => g.q))
  const content: Step[] = gaps.map((g) => {
    const top = g.names.slice(0, 3)
    const notYou = g.checked === 1 ? "the assistant we could check didn't name you" : `none of the ${g.checked} assistants named you`
    return {
      id: `gap:${g.q}`,
      q: g.q,
      kind: "write",
      tag: "Article",
      title: `A page that answers “${g.q}”`,
      we: articleWe(site),
      // A client's step stays from day 0 on, so its evidence says when it was seen.
      why: `${client ? `On day 0, ${notYou}` : notYou[0].toUpperCase() + notYou.slice(1)} for it.${g.others.length ? ` ${andList(g.others.map((e) => LABEL[e]))} named ${andList(g.names.length > 3 ? [...top, "others"] : top)} instead.` : ""}`,
      change: "The assistants get a page of yours that answers this question directly. The check every two weeks shows whether their answers start naming you.",
      you: site.work?.draft ? DRAFT_ARTICLE_YOU : ARTICLE_YOU,
    }
  })

  // The places the assistants quote instead of you: we prepare everything; from the owner only
  // what needs their own login or approval. Only a directory or marketplace becomes a profile or
  // listing step; a competitor's site becomes an article of ours, never a listing; a news site
  // becomes a pitch to its journalist.
  const listings: Step[] = []
  const rivals: Step[] = []
  const media: Step[] = []
  if (s?.sources?.length) {
    const dir = s.sources.find((x) => (x.type === "directory" || x.type === "marketplace") && (!isStoreHost(x.domain) || hasApp(site)))
    if (dir) {
      const c = citing(l.rows, dir.domain)
      const market = dir.type === "marketplace"
      const store = isStoreHost(dir.domain)
      const what = market ? "listing" : "profile"
      listings.push({
        id: `dir:${dir.domain}`,
        kind: "place",
        tag: market ? "Listing" : "Profile",
        title: `Your ${what} on ${dir.domain}`,
        we: `We prepare the ${what}: the text and every field, matching your site.`,
        why: seenIn(
          client,
          `${market ? "A marketplace" : "A directory with reviews"} the assistants quote`,
          `${c.n || dir.count} of ${s.of} answers to your questions`,
          c.n ? (c.named ? `${c.named} of those ${c.n}` : "none of them") : null,
        ),
        change: `The answers that quote ${dir.domain} find a complete, current ${what} of yours there.`,
        you: store ? STORE_YOU : `Signing in to ${dir.domain} to claim the ${what} (it has to be your own login), and approving the text.`,
      })
    }
    const rival = s.sources.find((x) => x.type === "competitor")
    if (rival) {
      let best: { q: string; n: number; named: number } | null = null
      // The question it is cited for most that is neither an Article step above nor a list question.
      for (const [i, r] of l.rows.entries()) {
        if (used.has(r.q) || listed[i]) continue
        const cite = Object.values(r.engines ?? {}).filter((a) => (a.sources ?? []).includes(rival.domain))
        if (cite.length && (!best || cite.length > best.n)) best = { q: r.q, n: cite.length, named: cite.filter((a) => a.named > 0).length }
      }
      if (best)
        rivals.push({
          id: `answer:${rival.domain}`,
          kind: "write",
          tag: "Article",
          title: `A fuller answer than ${rival.domain} to “${best.q}”`,
          we: articleWe(site),
          why: client
            ? `On day 0, ${rival.domain}, a competitor's site, was cited for it in ${answers(best.n)}; you were named in ${best.named ? `${best.named} of them` : "none of them"}.`
            : `${rival.domain}, a competitor's site, is cited for it in ${answers(best.n)}; you're named in ${best.named ? `${best.named} of them` : "none of them"}.`,
          change: "The assistants get a fuller answer of yours to quote for this question. The check every two weeks shows whether they start citing your site or naming you.",
          you: site.work?.draft ? DRAFT_ARTICLE_YOU : ARTICLE_YOU,
        })
    }
    const m = s.sources.find((x) => x.type === "roundup")
    if (m) {
      const c = citing(l.rows, m.domain)
      media.push({
        id: `media:${m.domain}`,
        kind: "place",
        tag: "Media",
        title: `An expert quote on ${m.domain}`,
        we: `We find the article on ${m.domain} that covers your service and its editor, and write the letter to the editor.`,
        why: seenIn(
          client,
          "A media site or guide the assistants quote",
          `${answers(c.n || m.count)} for your questions`,
          c.n ? (c.named ? `${c.named} of them` : "none of them") : null,
        ),
        change: `If the editor uses it, the answers that quote ${m.domain} find you mentioned there.`,
        you: "Approving the letter: it goes out from your address.",
      })
    }
    const news = s.sources.find((x) => x.type === "news")
    if (news) {
      const c = citing(l.rows, news.domain)
      media.push({
        id: `news:${news.domain}`,
        kind: "place",
        tag: "PR",
        title: `A story or comment for ${news.domain}`,
        we: `We find the journalist at ${news.domain} who covers your field and write the pitch: a story, data or a comment they can use.`,
        why: seenIn(
          client,
          "A news site the assistants quote",
          `${answers(c.n || news.count)} for your questions`,
          c.n ? (c.named ? `${c.named} of them` : "none of them") : null,
        ),
        change: "If the journalist uses it, you're mentioned on a news site the assistants already quote.",
        you: "Approving the pitch: it goes out from your address.",
      })
    }
  }

  // GEO 12 (10.12.2026): the profile in ChatGPT Business Hub (OpenAI, since 10 Nov 2026). It keeps the facts ChatGPT
  // shows right; OpenAI's help says it does not guarantee more visibility, so it is optional and comes last,
  // and it is never sold as a way into the answers (No 81). Set by hand: launch.py set <domain> step:chatgpt-hub.
  const hub: Step = {
    id: "chatgpt-hub",
    kind: "place",
    tag: "Profile",
    title: "Your profile in ChatGPT Business Hub",
    we: "We write the profile: your hours, address and services, the same as on your site and on Google.",
    why: "OpenAI lets a business claim its profile in ChatGPT. By OpenAI's own help, a profile does not change your visibility: it does not guarantee you are named, and ChatGPT still recommends on its own, from your site and what others write about you. What it does is keep the facts ChatGPT shows about you correct.",
    change: "When someone opens your business in ChatGPT, the hours, address and services are the right ones.",
    you: "Signing in to ChatGPT Business Hub to claim the profile (it has to be your own login), and approving the text.",
    optional: true,
  }

  // Ordered by impact; the crawler-check steps are left out while the check is still running.
  return [
    ...crawlers,
    ...content,
    ...listings,
    ...rivals,
    ...(tech.ssr ? [tech.ssr] : []),
    ...(tech.sitemap ? [tech.sitemap] : []),
    ...(tech.schema ? [tech.schema] : []),
    ...media,
    ...(tech.llms ? [tech.llms] : []),
    hub,
  ]
}

/** Who reads the plan: an account not on it (the offer, "Start the plan", at its own prices), a client
 *  on the plan or set up by hand (where each step stands), or a visitor of the public sample
 *  (read-only, with the price the public pages show this visitor, usePlanPrices). */
export type PlanMode = "offer" | "client" | "sample"

const PLAN_HOME = "/#geo-pricing"

const TAG_TONE: Record<Step["kind"], string> = {
  fix: "text-amber-800 bg-amber-50",
  write: "text-violet-700 bg-violet-50",
  place: "text-slate-600 bg-[#f8f7f6]",
}

// ── a client's plan: where each step stands ──

const YOUR_ARTICLES = "/business/dashboard/articles"
/** "Write to us" in the cabinet: ?site= picks the site, ?report= asks us to run a site's report. */
const SUPPORT = "/business/dashboard/support"
const YOUR_WEBSITE = "/business/dashboard/settings"

/** What a step shows a client: one chip, at most one link, and for a published article the latest
 *  weekly count of its question. Never why something was skipped, our notes, or a forecast. */
export interface StepStatus {
  text: string
  tone: "planned" | "work" | "wait" | "you" | "done"
  link?: { href: string; text: string; external?: boolean }
  week?: string
}

// The colours "Your website" gives the same words (settings/page.tsx LAUNCH_PILL).
const STATUS_TONE: Record<StepStatus["tone"], string> = {
  planned: "text-slate-600 bg-[#f8f7f6] border border-black/[0.07]",
  work: "text-violet-700 bg-violet-50 border border-violet-200",
  wait: "text-sky-800 bg-sky-50 border border-sky-200",
  you: "text-amber-900 bg-amber-50 border border-amber-300",
  done: "text-green-800 bg-green-50 border border-green-200",
}

export const PLANNED: StepStatus = { text: "Planned", tone: "planned" }
const ON_IT: StepStatus = { text: "We're on it", tone: "work" }
const CHECKING: StepStatus = { text: "We are checking", tone: "wait" }

/** A day the publisher counts in UTC ("2026-10-25"): the same date for every viewer. */
const fmtUtcDay = (d: string | null) =>
  d ? new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : ""

/** A launch item, or a step we set by hand, in the words "Your website" uses for it. */
function launchStatus(i: LaunchState, toYourWebsite: boolean): StepStatus {
  if (i.status === "ok" || i.status === "fixed") return { text: `Done ${fmtDate(i.updatedAt)}`.trim(), tone: "done" }
  // "Worth adding": optional, and nobody has started on it until we say so.
  if (i.status === "tip") return PLANNED
  if (i.status === "check") return CHECKING
  if (i.status === "you" || (i.who === "you" && ["issue", "handed", "todo"].includes(i.status)))
    return { text: "Needs you", tone: "you", link: toYourWebsite ? { href: YOUR_WEBSITE, text: "Your website →" } : undefined }
  if (i.status === "handed") return { text: "With your developer", tone: "wait" }
  return ON_IT
}

// The launch items behind each fix step (none behind "ssr": we work that out with the developer).
const FIX_ITEMS: Record<string, string[]> = {
  crawlers: ["firewall", "crawlers"],
  sitemap: ["sitemap", "gsc", "bing"],
  schema: ["structured_data"],
  llms: ["llms_txt"],
}
// Several items behind one fix: the one that waits on someone speaks for it, the client first.
const URGENCY = ["Needs you", "With your developer", "We are checking", "We're on it"]

function articleStatus(q: string, work: PlanWork): StepStatus {
  const a = work.articles[q]
  if (!a) return PLANNED
  if (a.state === "scheduled") return { text: `Scheduled for ${fmtUtcDay(a.date)}`, tone: "work" }
  if (a.state === "written")
    return { text: `Written, goes live ${fmtUtcDay(a.date)}`, tone: "work", link: { href: YOUR_ARTICLES, text: "Your articles →" } }
  if (a.state === "approval") return { text: "Sent to your WordPress for approval", tone: "wait" }
  if (a.state === "stopped") return { text: "Stopped by you", tone: "planned" }
  // Out. Its question's count once a weekly check has run since; day 0 beside it only when both
  // asked the same number of times (an answer counts as named in at least 1 of N asks).
  const w = work.week
  const now = w && a.date && Date.parse(w.finishedAt) > Date.parse(a.date) ? w.named[q] : undefined
  const then = w && work.day0.samples === w.samples ? work.day0.named[q] : undefined
  return {
    text: `Published ${fmtDate(a.date)}`.trim(),
    tone: "done",
    link: a.url ? { href: a.url, text: "Read it →", external: true } : undefined,
    week: now && now.of > 0 ? `Latest check: named by ${now.named} of ${now.of}${then && then.of > 0 ? ` (day 0: ${then.named} of ${then.of})` : ""}` : undefined,
  }
}

/** Where a step of a client's plan stands (site.work, lib/geo-report.ts planWork). */
export function stepStatus(step: Step, work: PlanWork | null | undefined): StepStatus {
  if (!work) return ON_IT
  if (step.q) return articleStatus(step.q, work)
  if (step.kind === "fix") {
    const items = (FIX_ITEMS[step.id] ?? []).map((k) => work.launch[k]).filter((i): i is LaunchState => Boolean(i))
    if (!items.length) return ON_IT
    const open = items
      .map((i) => launchStatus(i, true))
      .filter((st) => st.tone !== "done")
      .sort((a, b) => URGENCY.indexOf(a.text) - URGENCY.indexOf(b.text))
    // Every item behind it is in order by our daily check, yet the crawler check on this page still
    // finds the problem: one of the two is about to change.
    return open[0] ?? CHECKING
  }
  // A profile, listing, media, PR or rival-answer step: nothing checks that work, so only what we set
  // by hand (launch.py set <domain> step:<id>).
  const r = work.launch[`step:${step.id}`]
  return r && r.status !== "tip" ? launchStatus(r, false) : PLANNED
}

/** Where a place on the plan page stands: what we set by hand for its step (launch.py set <domain>
 *  step:<dir|media|news>:<domain>, the ids planSteps gives them), "Planned" until there is something to say.
 *  Never "We're on it" for a place nobody has started on. */
export function placeStatus(domain: string, type: string, work: PlanWork | null | undefined): StepStatus {
  const kind = type === "roundup" ? "media" : type === "news" ? "news" : "dir"
  const r = work?.launch[`step:${kind}:${domain}`]
  return r && r.status !== "tip" ? launchStatus(r, false) : PLANNED
}

/** Under a client's plan, newest first: launch items the check saw fixed or we set in order by hand,
 *  steps we marked done, and the plan's articles that are out. */
function doneList(steps: Step[], work: PlanWork) {
  const out: { key: string; title: string; date: string | null; href?: string }[] = []
  for (const [key, i] of Object.entries(work.launch)) {
    if (!i.done) continue
    const title = key.startsWith("step:") ? steps.find((st) => `step:${st.id}` === key)?.title : i.title
    if (title) out.push({ key, title, date: i.updatedAt })
  }
  for (const [q, a] of Object.entries(work.articles))
    if (a.state === "published") out.push({ key: `article:${q}`, title: a.title || q, date: a.date, href: a.url ?? undefined })
  return out.sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""))
}

const LINE = "text-sm text-slate-600 leading-relaxed mt-1 break-words"
const LEAD = "font-semibold text-[#1b1916]"
const CHIP = "text-[10px] font-bold uppercase tracking-wide rounded-full px-2 py-0.5"
const STEP_N = "shrink-0 mt-px w-6 h-6 rounded-full grid place-items-center text-xs font-bold bg-violet-50 text-violet-700"

/** Where a step stands, for a client: the chip and its link. */
export function StatusChip({ status }: { status: StepStatus }) {
  return (
    <>
      <span className={`${CHIP} ${STATUS_TONE[status.tone]}`}>{status.text}</span>
      {status.link && (
        <a
          href={status.link.href}
          {...(status.link.external ? { target: "_blank", rel: "noopener" } : {})}
          className="text-xs font-semibold text-violet-700 hover:underline"
        >
          {status.link.text}
        </a>
      )}
    </>
  )
}

function PlanStep({ n, step, status }: { n: number; step: Step; status: StepStatus | null }) {
  return (
    <li className="rounded-xl border border-black/[0.07] bg-white p-4">
      <div className="flex gap-3">
        <span className={STEP_N}>{n}</span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className={`${CHIP} ${TAG_TONE[step.kind]}`}>{step.tag}</span>
            {step.optional && <span className={`${CHIP} text-slate-500 bg-[#f8f7f6]`}>Optional</span>}
            {status && <StatusChip status={status} />}
          </div>
          <p className="mt-1.5 text-sm font-semibold leading-snug break-words">{step.title}</p>
          {status?.week && <p className="mt-1 text-xs font-semibold text-slate-700">{status.week}</p>}
          <p className={`${LINE} mt-1.5`}>
            <span className={LEAD}>We do: </span>
            {step.we}
          </p>
          <p className={LINE}>
            <span className={LEAD}>Why: </span>
            {step.why}
          </p>
          <p className={LINE}>
            <span className={LEAD}>What it should change: </span>
            {step.change}
          </p>
          {step.you && (
            <p className={LINE}>
              <span className={LEAD}>From you: </span>
              {step.you}
            </p>
          )}
        </div>
      </div>
    </li>
  )
}

// The Article steps for the buyer questions (planSteps' "gap:" steps) differ only in the question and
// its evidence. From ARTICLES_AS_ONE of them on they are one card: what we do, what it should change
// and what we need from you said once, then the questions, each with its evidence and, for a client,
// where its article stands. Every other step (fixes, profiles, the answer to a competitor's page,
// media) keeps its own card.
const ARTICLES_AS_ONE = 3
const ARTICLES_SHOWN = 3
type PlanItem = { step: Step } | { articles: Step[] }

function planItems(steps: Step[]): PlanItem[] {
  const articles = steps.filter((st) => st.id.startsWith("gap:"))
  if (articles.length < ARTICLES_AS_ONE) return steps.map((step) => ({ step }))
  const out: PlanItem[] = []
  for (const step of steps) {
    if (!step.id.startsWith("gap:")) out.push({ step })
    else if (step === articles[0]) out.push({ articles })
  }
  return out
}

function ArticlesStep({ n, steps, work, client }: { n: number; steps: Step[]; work: PlanWork | null | undefined; client: boolean }) {
  const [all, setAll] = useState(false)
  const shown = all ? steps : steps.slice(0, ARTICLES_SHOWN)
  return (
    <li className="rounded-xl border border-black/[0.07] bg-white p-4">
      <div className="flex gap-3">
        <span className={STEP_N}>{n}</span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className={`${CHIP} ${TAG_TONE.write}`}>{steps[0].tag}</span>
          </div>
          <p className="mt-1.5 text-sm font-semibold leading-snug">Articles for {steps.length} of your buyer questions</p>
          <p className={`${LINE} mt-1.5`}>
            <span className={LEAD}>We do: </span>
            {work?.draft
              ? "We research and write an article for each question and send it to your WordPress as a draft."
              : "We research and write an article for each question, and publish it on your site."}
          </p>
          <p className={LINE}>
            <span className={LEAD}>Why: </span>
            {client ? "On day 0 the assistants did not name you for these questions." : "The assistants named others for these questions, not you."}
          </p>
          <ol className="mt-2 space-y-2">
            {shown.map((st) => {
              const status = client ? stepStatus(st, work) : null
              return (
                <li key={st.id} className="rounded-lg bg-[#f8f7f6] px-3 py-2.5">
                  {status && (
                    <div className="mb-1 flex flex-wrap items-center gap-1.5">
                      <StatusChip status={status} />
                    </div>
                  )}
                  <p className="text-sm font-semibold leading-snug break-words">“{st.q}”</p>
                  {status?.week && <p className="mt-0.5 text-xs font-semibold text-slate-700">{status.week}</p>}
                  <p className="mt-0.5 text-xs text-slate-600 leading-relaxed break-words">{st.why}</p>
                </li>
              )
            })}
          </ol>
          {steps.length > ARTICLES_SHOWN && (
            <button type="button" onClick={() => setAll((v) => !v)} aria-expanded={all} className="mt-2 text-xs font-semibold text-violet-700 hover:underline">
              {all ? "Show fewer" : `Show all ${steps.length} questions`}
            </button>
          )}
          <p className={`${LINE} mt-2`}>
            <span className={LEAD}>What it should change: </span>
            The assistants get a page of yours that answers each question directly. The check every two weeks shows whether their answers
            start naming you.
          </p>
          {steps[0].you && (
            <p className={LINE}>
              <span className={LEAD}>From you: </span>
              {steps[0].you}
            </p>
          )}
        </div>
      </div>
    </li>
  )
}

/** The end of the report: what we do for the site, step by step. For an account not on the plan,
 *  "Start the plan" and the walkthrough, with its own prices (/api/geo/report price), right under the
 *  plan's summary and before the steps; for a client, where each step stands and what is done. The
 *  public sample names the visitor's price (usePlanPrices). The article steps for the buyer questions are one card (planItems).
 *  Under "Start the plan", for an account that may have one, the launch-rewards wheel or the reward
 *  won (../launch-wheel.tsx; never on the sample, never for a client). Before the report is ready, a
 *  reward won on the website before the account is said to be waiting for it (PendingReward). */
export function YourPlan({
  site,
  steps,
  ready,
  mode,
  prices,
}: {
  site: SiteReport
  steps: Step[]
  ready: boolean
  mode: PlanMode
  /** The account's plan prices; null while they load or if they could not be read: no price is named. */
  prices?: GeoPrices | null
}) {
  const client = mode === "client"
  const done = client && site.work ? doneList(steps, site.work) : []
  const sample = mode === "sample"
  const planHref = sample ? PLAN_HOME : `/business/dashboard/plan?site=${encodeURIComponent(site.domain)}`
  const visitor = usePlanPrices()
  // 22 Nov 2026 (Venture OS task 73): the price is always named. The account's own prices when they are
  // read; until then, or if they cannot be read, the public price every visitor sees ($499 for everyone
  // since 10 Nov 2026), never "you see your price on the next page".
  const p = sample ? visitor : (prices ?? visitor)
  const yearOff = `${Math.round(YEAR_DISCOUNT * 100)}% off`
  const items = planItems(steps)
  // Who the assistants name instead, from the same report the page shows (top 3), and the plan's first step.
  const rivals = (fullReport(site)?.summary.named_instead ?? []).slice(0, 3).map((r) => r.name)
  const nextStep = steps[0]?.title ?? ""
  // Free setup won or given for this site: the line above the reward's panel must not still charge for it.
  const [promo] = usePromo(mode === "offer")
  const setupWon = liveReward(promo, site.domain) === "setup_free"
  return (
    <section id="your-plan" data-attention="report-plan" className={`${card} scroll-mt-24`}>
      <h2 className="font-bold text-lg">Your plan</h2>
      {!ready ? (
        <>
          <p className="text-sm text-slate-500 mt-3">Fills in when your full report is ready.</p>
          {mode === "offer" && <PendingReward />}
        </>
      ) : (
        <>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            {client
              ? `What we do for ${site.domain}, most important first. Each step says where it stands, why and what it should change; the check every two weeks shows whether it did.`
              : sample
                ? `What the audit's 90-day plan looks like for ${site.domain}, most important first: why, from the report, and what it should change.`
                : `Who AI names instead of ${site.domain}, from your report. The plan of what to change comes with the audit.`}
          </p>
          {/* The offer comes right under the summary, not after every step. */}
          {!client && (
            <div className="mt-4 rounded-xl bg-[#1b1916] text-white p-5 sm:p-6">
              <p className="font-extrabold text-lg">{steps.length > 0 ? "We do every step below in a 90-day sprint" : "We do all of this in a 90-day sprint"}</p>
              <p className="text-sm text-white/80 mt-1.5 leading-relaxed">
                The articles, the fixes and the places the assistants quote, for {sample ? "your site" : site.domain}; and every two weeks all 20
                questions put to all 4 assistants, 3 times each, so you see what moved and we push wherever you&apos;re still missing.
              </p>
              {/* The growth guarantee (owner's decision, 30 Oct 2026): the line with its "*"; its footnote
                  (GuaranteeFootnote) is the last line of the page. */}
              {rivals.length > 0 && (
                <p className="text-sm text-white/80 mt-3 leading-relaxed">
                  <span className="text-white/60">Named instead of {sample ? "this site" : "you"} right now:</span>{" "}
                  <b className="text-white">{rivals.join(", ")}</b>
                </p>
              )}
              {nextStep && (
                <p className="text-sm text-white/80 mt-1.5 leading-relaxed">
                  <span className="text-white/60">First step we take:</span> <b className="text-white">{nextStep}</b>
                </p>
              )}
              <p className="text-sm sm:text-base font-bold text-white mt-3">If on day 90 of the sprint AI assistants don&apos;t name you more often than on day 0, the next 90 days of work are on us.*</p>
              <div data-attention="report-price" className="mt-4 flex flex-col sm:flex-row sm:items-center gap-3">
                {/* The ladder since 21 Dec 2026 (VOS 204/205), the same for everyone. */}
                <p className="flex-1 text-sm text-white/80">
                  Start with the AI Visibility Audit, <b className="text-white tabular-nums">{LADDER_USD.audit}</b> (credited to the sprint within{" "}
                  {LADDER.audit.creditDays} days). The 90-Day Sprint is <b className="text-white tabular-nums">{LADDER_USD.sprint}</b> in two payments; support
                  after it {LADDER_USD.support} a month.
                </p>
                <a
                  href={planHref}
                  className="w-full sm:w-auto inline-flex justify-center rounded-xl bg-white text-[#1b1916] hover:bg-violet-50 px-5 py-3 text-sm font-bold"
                >
                  {sample ? "See prices" : "Order the audit"}
                </a>
              </div>
              <div className="mt-3 flex flex-col sm:flex-row gap-2.5">
                {/* An invoice, made by hand in Stripe (task 73), and the founder's calendar: 30 minutes, the same call as
                    everywhere else on the site (06.12.2026; was "Book 15 minutes" into the support form). The sample
                    report shows the call too: it is read by people deciding. */}
                {!sample && (
                  <a
                    href={`${SUPPORT}?site=${encodeURIComponent(site.domain)}&invoice=1`}
                    className="inline-flex justify-center rounded-xl border border-white/30 hover:bg-white/[0.08] px-4 py-2.5 text-sm font-semibold text-white"
                  >
                    Get an invoice
                  </a>
                )}
                <a
                  href={callUrl(sample ? "sample-report" : "report")}
                  target="_blank"
                  rel="noopener"
                  className="inline-flex justify-center rounded-xl border border-white/30 hover:bg-white/[0.08] px-4 py-2.5 text-sm font-semibold text-white"
                >
                  Book 30 minutes with Kiryl, the founder
                </a>
              </div>
              {/* 21.12.2026 (Kiryl): the free report gives the numbers; the 90-day plan, the "why" and the review come with
                  the audit. The launch-rewards wheel (old prices) is not offered any more. */}
            </div>
          )}
          {steps.length === 0 && <p className="text-sm text-slate-600 mt-4">Nothing in this report stands out as urgent.</p>}
          {mode === "offer" && steps.length > 0 && (
            <p className="mt-4 text-sm text-slate-700 leading-relaxed">
              The 90-day plan for {site.domain}, step by step with why each step matters, comes with the AI Visibility Audit ({LADDER_USD.audit}),
              together with 240 answers and a 30-minute review.{" "}
              <a href={`${LADDER_PAY.audit}?utm_source=report&lang=en&site=${encodeURIComponent(site.domain)}`} className="font-semibold text-violet-700 hover:underline">
                Order the audit →
              </a>
            </p>
          )}
          {mode !== "offer" && items.length > 0 && (
            <ol className="mt-4 space-y-3">
              {items.map((it, i) =>
                "articles" in it ? (
                  <ArticlesStep key="articles" n={i + 1} steps={it.articles} work={site.work} client={client} />
                ) : (
                  <PlanStep key={it.step.id} n={i + 1} step={it.step} status={client ? stepStatus(it.step, site.work) : null} />
                )
              )}
            </ol>
          )}
          {done.length > 0 && (
            <div className="mt-5">
              <p className={label}>Done</p>
              <ul className="mt-2 rounded-xl border border-black/[0.07] bg-white divide-y divide-black/[0.06]">
                {done.map((d) => (
                  <li key={d.key} className="flex items-start gap-3 px-4 py-2.5 text-sm">
                    <span aria-hidden className="mt-px font-bold text-green-700">✓</span>
                    <span className="min-w-0 flex-1 break-words">
                      {d.href ? (
                        <a href={d.href} target="_blank" rel="noopener" className="hover:underline">
                          {d.title}
                        </a>
                      ) : (
                        d.title
                      )}
                    </span>
                    <span className="shrink-0 text-xs text-slate-500 tabular-nums">{fmtDate(d.date)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {client ? (
            <a href={YOUR_ARTICLES} className="mt-4 inline-block text-sm font-semibold text-violet-700 hover:underline">
              Your articles →
            </a>
          ) : (
            sample && steps.length > 0 && (
              <a href={planHref} className="mt-4 inline-block text-sm font-semibold text-violet-700 hover:underline">
                See prices →
              </a>
            )
          )}
        </>
      )}
    </section>
  )
}

/** The growth guarantee's footnote (owner's decision, 30 Oct 2026): the guarantee's line (YourPlan, the
 *  plan page) carries only its "*"; this, the condition with the link to the Terms, is the last small line
 *  at the bottom of the cabinet page. English, as the line is. */
export function GuaranteeFootnote() {
  return (
    <p className="text-xs text-slate-500">
      * Result guarantee of the 90-Day Sprint: counted on your day-0 questions, 4 assistants, 3 asks each — the average of the last two
      measurements before day 90 against day 0. If it is not higher, the next 90 days of work are on us. Conditions:{" "}
      <a href="/terms#growth-guarantee" className="underline">
        Terms
      </a>
      .
    </p>
  )
}

/** The report from the headline down to the questions; the cabinet and the public sample share it. */
export function ReportSections({
  site,
  showBase,
  onToggleBase,
  onOpenRun,
  readOnly,
  forecast,
}: {
  site: SiteReport
  showBase?: boolean
  onToggleBase?: () => void
  /** The cabinet: a point of the trend opens its report, as the history does. */
  onOpenRun?: (id: string) => void
  readOnly?: boolean
  /** Under the headline card: the forecast an account without the plan sees (page.tsx). */
  forecast?: React.ReactNode
}) {
  const latest = site.latest
  const full = fullReport(site)
  if (!latest || !full) return null
  const fromDay0 = full !== latest
  const you = site.business || site.domain
  // Only the first report of an account without the plan (the forecast is passed only then), and only when
  // someone is named instead.
  const namesFirst = latest.kind !== "weekly" && Boolean(forecast) && (full.summary.named_instead?.length ?? 0) > 0
  return (
    <>
      {latest.kind === "weekly" ? (
        <>
          <WeeklyHero site={site} onShowBaseline={site.baseline ? onToggleBase : undefined} onOpenRun={onOpenRun} readOnly={readOnly} />
          <WhatChanged changes={latest.summary.changes ?? []} />
          {fromDay0 && (
            <WhereNamed rows={latest.rows} engines={latest.engines} samples={latest.samples} asked={latest.finishedAt} title="Questions in this check" />
          )}
        </>
      ) : namesFirst ? (
        <>
          {/* 09.12.2026 site storm (6_atoms.md F5): an account without the plan reads its first report from the top
              down; people spent 4 s on the count and 83 s on the plan. So who is named instead and the plan come
              first, the count after them. */}
          <NamedInstead summary={full.summary} you={you} />
          {forecast}
          <Hero report={latest} />
        </>
      ) : (
        <Hero report={latest} />
      )}
      {!namesFirst && forecast}
      {fromDay0 && (
        <p className="text-xs font-semibold text-slate-600 px-1">
          From {readOnly ? "the" : "your"} day-0 report · {fmtDate(full.finishedAt)} · {full.rows.length} questions × {full.engines.length} assistants,{" "}
          {full.samples === 1 ? "each asked once" : `${full.samples} asks each`}
        </p>
      )}
      {fromDay0 && showBase && <Hero report={full} />}
      {/* One column below xl: without it the column takes the width of the longest line and the cards
          run off a phone's screen. */}
      {namesFirst ? (
        <Sources summary={full.summary} />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          <NamedInstead summary={full.summary} you={you} />
          <Sources summary={full.summary} />
        </div>
      )}
      <ShareOfVoice voice={full.voice} engines={full.engines} you={you} named={full.summary.named_instead} />
      <WhereNamed rows={full.rows} engines={full.engines} samples={full.samples} asked={full.finishedAt} />
      <MethodNote questions={full.rows.length} engines={full.engines.length} samples={full.samples} />
    </>
  )
}

/** The one measurement method (22 Nov 2026, Venture OS task 60), the same facts as the landing
 *  (geoSections work.method) and /terms#growth-guarantee; it must follow /root/geo_check (service.py
 *  baseline samples, weekly.py asks_for). Internally a move of 2 pairs or less out of 80 is read as noise
 *  (the three same-day passes of one site gave 7 / 9 / 8); publicly we only say "judge by the average". */
function MethodNote({ questions, engines, samples }: { questions: number; engines: number; samples: number }) {
  return (
    <section id="how-we-count" className={`${card} text-sm text-slate-600 leading-relaxed`}>
      <h2 className="font-bold text-base text-[#1b1916]">How we count</h2>
      <p className="mt-2">
        The same customer questions every time, none with your name, in your customers&apos; language (with the city and country for a local
        business), asked to ChatGPT, Claude, Gemini and Perplexity with web search on. This report: {questions} questions × {engines} assistants,{" "}
        {samples === 1 ? "each asked once" : `${samples} asks each`} ({questions * engines * samples} answers). On the plan every question is asked 3 times,
        every two weeks.
      </p>
      <p className="mt-2">
        A question counts for an assistant when at least one of its answers names you or links to your site, so the score is out of{" "}
        {questions * engines}. Reports are compared only when measured the same way. Answers vary from ask to ask, so judge by the average of two
        checks against day 0, not by one answer.
      </p>
    </section>
  )
}

// ── every report, newest first ────────────────────────────────────────────────────────────────

/** Every finished report of the site, newest first: the count, per assistant, and the change since
 *  day 0 where both were measured the same way. A row opens that report; the latest one is the page
 *  itself. The cabinet only: the public sample has no history to open. */
/** What our work delivered, above the report, a month at a time. The text comes in the client's language from the
 *  VM (/root/geo_report.py --cabinet), which counts only what the stored data proves. In a month's first days it
 *  opens on the month before, the one the email of the 1st announces. */
export function WorkResults({ results }: { results: WorkResult[] }) {
  const [picked, setPicked] = useState<string | null>(null)
  const now = new Date()
  const thisMonth = now.toISOString().slice(0, 7)
  const opening = results.find((r) => !(now.getUTCDate() <= 10 && r.month === thisMonth)) ?? results[0]
  const shown = results.find((r) => r.month === picked) ?? opening
  if (!shown) return null
  const link = "font-medium text-violet-700 hover:underline"
  return (
    <section className={`${card} border-l-4 border-l-violet-600`} lang={shown.lang}>
      <h2 className="font-bold text-lg">{shown.title}</h2>
      {results.length > 1 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {results.map((r) => (
            <button
              key={r.month}
              type="button"
              onClick={() => setPicked(r.month)}
              aria-current={r.month === shown.month ? "true" : undefined}
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                r.month === shown.month ? "bg-violet-600 text-white" : "bg-black/[0.05] text-slate-600 hover:bg-black/[0.09]"
              }`}
            >
              {r.monthName}
            </button>
          ))}
        </div>
      )}
      <div className="mt-2 divide-y divide-black/[0.06]">
        {shown.rows.map((r, i) => (
          <div key={i} className="flex items-baseline gap-4 py-3">
            {r.n !== null && <div className="shrink-0 w-[4.75rem] text-3xl font-bold leading-none text-violet-600 tabular-nums">{r.n}</div>}
            <div className="min-w-0 flex-1 break-words">
              {r.label && <div className="font-semibold">{r.label}</div>}
              {r.most && (
                <div className="mt-0.5 text-sm text-slate-500">
                  {r.most.text}{" "}
                  <a href={r.most.href} target="_blank" rel="noopener noreferrer" className={link}>
                    {r.most.title}
                  </a>
                </div>
              )}
              {r.items && r.items.length > 0 && (
                <ul className="mt-1.5 list-disc space-y-1.5 pl-5 text-sm">
                  {r.items.map((it, j) => (
                    <li key={j}>
                      {it.href ? (
                        <a href={it.href} target="_blank" rel="noopener noreferrer" className={link}>
                          {it.title}
                        </a>
                      ) : (
                        it.text
                      )}
                      {it.subs?.map((s) => (
                        <div key={s} className="text-slate-500">
                          {s}
                        </div>
                      ))}
                    </li>
                  ))}
                </ul>
              )}
              {r.subs?.map((s) => (
                <div key={s} className="mt-0.5 text-sm text-slate-500">
                  {s}
                </div>
              ))}
              {r.fixes && r.fixes.length > 0 && (
                <>
                  <div className="mt-2 text-sm text-slate-500">{r.fixesTitle}</div>
                  <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
                    {r.fixes.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
      {shown.note && <p className="mt-1 border-t border-black/[0.06] pt-3 text-sm text-slate-600">{shown.note}</p>}
    </section>
  )
}

export function History({ site, openId, onOpen }: { site: SiteReport; openId: string | null; onOpen: (id: string) => void }) {
  const noPlanTalk = useContext(NoPlanTalk)
  const h = site.history
  const latest = h[h.length - 1]
  if (!latest) return null
  const day0 = dayZero(h, latest.basis)
  const onScreen = openId ?? latest.id
  return (
    <section data-attention="report-history" className={card}>
      <h2 className="font-bold text-lg">History</h2>
      <p className="text-xs text-slate-500 mt-1 leading-relaxed">
        Every report for {site.domain}, newest first. Change is against day 0, same questions.
      </p>
      <ul className="mt-3 divide-y divide-black/[0.06]">
        {[...h].reverse().map((r) => {
          const missing = unchecked(r)
          const same = r.basis === latest.basis
          const d = same && day0 && r.kind === "weekly" && !missing.length && r.of === day0.of ? r.named - day0.named : null
          const change = !same
            ? basisLabel(r)
            : r.id === day0?.id
              ? "Starting point"
              : d === null
                ? "—"
                : d === 0
                  ? "Same as day 0"
                  : `${d > 0 ? "+" : "−"}${Math.abs(d)} vs day 0`
          return (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => onOpen(r.id)}
                aria-current={r.id === onScreen ? "true" : undefined}
                className={`w-full text-left py-3 px-2 rounded-lg flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-4 ${
                  r.id === onScreen ? "bg-violet-50" : "hover:bg-[#f8f7f6]"
                }`}
              >
                <span className="flex-1 min-w-0">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                    <span className="font-semibold">{fmtDate(r.finishedAt)}</span>
                    <span className="text-slate-500">{r.kind === "weekly" ? "Regular check" : "Day-0 report"}</span>
                    {r.id === latest.id && (
                      <span className="text-[10px] font-bold uppercase tracking-wide text-violet-700 bg-violet-100 rounded-full px-2 py-0.5">
                        Latest
                      </span>
                    )}
                    {missing.length > 0 && (
                      <span
                        title={`${missing.map((e) => LABEL[e]).join(", ")} couldn't be fully checked`}
                        className="text-[10px] font-bold uppercase tracking-wide text-amber-800 bg-amber-50 rounded-full px-2 py-0.5"
                      >
                        Partial
                      </span>
                    )}
                  </span>
                  <span className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-600 tabular-nums">
                    {ENGINES.filter((e) => r.engines[e]).map((e) => (
                      <span key={e} title={LABEL[e]} className="inline-flex items-center gap-1">
                        <EngineMark engine={e} className="w-3.5 h-3.5 text-slate-500" />
                        <span className="sr-only">{LABEL[e]}</span>
                        {r.engines[e].of ? (
                          <>
                            {r.engines[e].named}
                            <span className="text-slate-400">/{r.engines[e].of}</span>
                          </>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </span>
                    ))}
                  </span>
                </span>
                <span className="shrink-0 flex items-baseline justify-between sm:justify-end gap-3">
                  <span className="text-sm text-slate-700">
                    Named in <b className="text-violet-700 tabular-nums">{r.named}</b> of {r.of}
                  </span>
                  <span
                    title={d !== null && day0 ? `Day 0, same questions: ${day0.named} of ${day0.of}` : undefined}
                    className={`sm:w-32 sm:text-right text-xs font-semibold tabular-nums ${d !== null && d > 0 ? "text-violet-700" : "text-slate-500"}`}
                  >
                    {change}
                  </span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      {h.length === 1 && latest.kind === "baseline" && !noPlanTalk && (
        <p className="text-xs text-slate-500 mt-3">
          {onPlan(site) ? "The first regular check comes about two weeks after day 0." : "A check every two weeks comes with the plan."}
        </p>
      )}
    </section>
  )
}

/** A report opened from the history, drawn with the report's own cards in place of this week's. */
export function RunView({
  site,
  run,
  onBack,
  onRetry,
}: {
  site: SiteReport
  run: Report | "loading" | "failed"
  onBack: () => void
  onRetry: () => void
}) {
  const back = (
    <div>
      <button type="button" onClick={onBack} className="text-sm font-semibold text-violet-700 hover:underline">
        ← Back to {site.latest?.kind === "weekly" ? "the latest check" : "the latest report"}
      </button>
    </div>
  )
  if (run === "loading")
    return (
      <>
        {back}
        <div className="h-48 rounded-2xl bg-white/60 animate-pulse" />
      </>
    )
  if (run === "failed")
    return (
      <>
        {back}
        <div className={`${card} text-sm text-slate-700`}>
          We couldn&apos;t open this report.{" "}
          <button type="button" onClick={onRetry} className="font-semibold text-violet-700 hover:underline">
            Try again
          </button>
        </div>
      </>
    )
  // Laid out as ReportSections lays it.
  return (
    <>
      {back}
      <Hero report={run} />
      {run.kind === "weekly" && <WhatChanged changes={run.summary.changes ?? []} title="What changed in that check" />}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <NamedInstead summary={run.summary} you={site.business || site.domain} />
        <Sources summary={run.summary} />
      </div>
      <ShareOfVoice voice={run.voice} engines={run.engines} you={site.business || site.domain} named={run.summary.named_instead} />
      <WhereNamed rows={run.rows} engines={run.engines} samples={run.samples} asked={run.finishedAt} />
    </>
  )
}

// ── placeholders and adding a site ────────────────────────────────────────────────────────────

export function Pending({ title }: { title: string }) {
  return (
    <section className={card}>
      <h2 className="font-bold text-lg text-slate-400">{title}</h2>
      <div className="mt-4 space-y-2">
        <div className="h-3 w-3/4 rounded bg-slate-100" />
        <div className="h-3 w-1/2 rounded bg-slate-100" />
      </div>
      <p className="text-xs text-slate-400 mt-4">Fills in when your full report is ready.</p>
    </section>
  )
}

const FOLLOW_ERRORS: Record<string, string> = {
  limit_user: "An account follows up to 3 sites.",
  unreachable: "We couldn't open that site. If our check can't, AI crawlers may not either.",
  questions_failed: "We couldn't read enough text on that site to work out what its buyers ask.",
  invalid_url: "That doesn't look like a website address. Enter it like yourcompany.com.",
}

/** /api/geo/follow's answers for a report past the free one: the account's site is taken
 *  ("report_limit") or this connection already had one ("report_ip_used", geo_check/service.py). */
export const REPORT_USED = new Set(["report_limit", "report_ip_used"])

export function AddSite({
  onAdd,
  busy,
  error,
  first,
  reportUsed,
}: {
  onAdd: (site: string) => void
  busy: boolean
  /** `domain` is empty when the page only knows the server would refuse a new site (after a reload). */
  error: { domain: string; error: string } | null
  first?: boolean
  /** The server would refuse a new site (/api/geo/report reportLimit): another site's report is run on request. */
  reportUsed?: boolean
}) {
  const m = useT(visibilityOpening)
  const [v, setV] = useState("")
  // Past the free report (REPORT_USED, naming the domain as the server spells it) the form gives way to
  // "contact us and we'll run it for you": any other site would be refused the same way. Never a price.
  if (error && REPORT_USED.has(error.error))
    return (
      <section className={card} aria-live="polite">
        <p className="font-bold text-lg leading-snug">{error.error === "report_ip_used" ? m.usedConnection : m.usedAccount}</p>
        {error.domain && <p className="text-sm text-slate-600 mt-1 break-words">{m.site(error.domain)}</p>}
        <a
          href={error.domain ? `${SUPPORT}?report=${encodeURIComponent(error.domain)}` : SUPPORT}
          className="mt-4 inline-flex justify-center w-full sm:w-auto rounded-xl bg-violet-600 hover:bg-violet-500 text-white px-6 py-3 text-sm font-semibold"
        >
          {m.contact}
        </a>
      </section>
    )
  return (
    <section className={card}>
      <h2 className="font-bold text-lg">{first ? "See what AI assistants say about you" : "Add a site"}</h2>
      <p className="text-sm text-slate-600 mt-1 leading-relaxed">
        We put 20 questions your buyers ask to ChatGPT, Claude, Gemini and Perplexity. It takes a few minutes and comes with your account.
        {reportUsed && (
          <>
            {" "}
            {m.reportUsedHint}{" "}
            <a href={SUPPORT} className="font-semibold text-violet-700 hover:underline">
              {m.contact}
            </a>
          </>
        )}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (v.trim().length >= 3 && !busy) onAdd(v.trim())
        }}
        className="mt-4 flex flex-col sm:flex-row gap-2.5"
      >
        <input
          value={v}
          onChange={(e) => setV(e.target.value)}
          placeholder="yourcompany.com"
          aria-label="Your website address"
          className="flex-1 rounded-xl border border-black/15 bg-white px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-violet-400"
        />
        <button
          type="submit"
          disabled={busy || v.trim().length < 3}
          className="rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white px-6 py-3 text-sm font-semibold"
        >
          {busy ? "Starting…" : "Run my report"}
        </button>
      </form>
      {error && (
        <p className="text-sm text-red-700 mt-3">
          {error.domain}: {FOLLOW_ERRORS[error.error] ?? "That didn't work. Try again in a minute."}
        </p>
      )}
    </section>
  )
}

/** The first screen while the site checked on the homepage is being followed ("Opening your answers for
 *  …", in place of an empty address form), and a retry when that fails: the page keeps the site and the
 *  check's handoff for it. One live region, so a screen reader hears the switch. */
export function OpeningSite({
  domain,
  busy,
  error,
  onRetry,
  onOther,
}: {
  domain: string
  busy: boolean
  /** The error /api/geo/follow returned; null while it is still working. */
  error: string | null
  onRetry: () => void
  onOther: () => void
}) {
  const m = useT(visibilityOpening)
  const failed = !busy && error !== null
  const reason = error === "unreachable" ? m.reasonSite : error === "questions_failed" ? m.reasonText : m.reasonOther
  return (
    <section className={card} aria-live="polite">
      {failed ? (
        <>
          <h2 className="font-bold text-lg break-words">{m.failedTitle(domain)}</h2>
          <p className="text-sm text-slate-600 mt-1 leading-relaxed">{reason}</p>
          <div className="mt-4 flex flex-col sm:flex-row sm:items-center gap-3">
            <button
              type="button"
              onClick={onRetry}
              className="rounded-xl bg-violet-600 hover:bg-violet-500 text-white px-6 py-3 text-sm font-semibold focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2"
            >
              {m.retry}
            </button>
            <button
              type="button"
              onClick={onOther}
              className="rounded-xl px-3 py-2 text-sm font-semibold text-violet-700 hover:underline focus-visible:ring-2 focus-visible:ring-violet-400"
            >
              {m.other}
            </button>
          </div>
        </>
      ) : (
        <div className="flex items-center gap-3">
          <span aria-hidden className="w-5 h-5 shrink-0 rounded-full border-2 border-violet-300 border-t-violet-700 animate-spin" />
          <h2 className="font-bold text-lg break-words min-w-0">{m.opening(domain)}</h2>
        </div>
      )}
    </section>
  )
}
