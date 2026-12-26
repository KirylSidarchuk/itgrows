"use client"

import { useState, useRef, useEffect, useCallback, useId } from "react"
import { entryProps } from "@/lib/entry-attribution"
import AiAnswers, { goToReportForm, REPORT_FORM_ID, type TeaserView } from "./AiAnswers"
import OpenAnswersBar from "./OpenAnswersBar"
import GuestRewardNote from "@/components/geo/GuestRewardNote"
import LocaleLink from "@/components/i18n/LocaleLink"
import { useLocale, useT } from "@/components/i18n/LocaleProvider"
import { useConsent, useSettingsOpen } from "@/components/consent/consent"
import { handOff, rememberChecked } from "@/lib/geo-handoff"
import { formatNumber } from "@/lib/i18n/format"
import { localePath } from "@/lib/i18n/paths"
import ns from "@/lib/i18n/messages/auditForm"
import { MAIN_BUTTON } from "@/components/geo/motion"
import homeV2 from "@/lib/i18n/messages/homeV2"
import { useAttention } from "@/components/geo/useAttention"

type Verdict = "blocked" | "allowed" | "wildcard" | "none"

interface Audit {
  site: string
  unreachable?: boolean
  checkedUrl: string
  robots: { found: boolean; bots: { bot: string; verdict: Verdict }[] }
  liveFetch: { bot: string; status: number; blocked: boolean }[]
  humanStatus: number
  surface: { urlCount: number; sitemapKind: "none" | "urlset" | "index"; isFloor: boolean; answerPages: number; partial: boolean; read?: boolean }
  llmsTxt: boolean
  structuredData: { count: number; types: string[] }
  serverRenderedWords: number
  pathBlocks?: { bot: string; checked: number; blocked: number; rules: { rule: string; count: number }[]; examples: string[] }[]
}

const TONE = {
  bad: "text-red-700 bg-red-50 border-red-200",
  good: "text-green-700 bg-green-50 border-green-200",
  warn: "text-amber-700 bg-amber-50 border-amber-200",
} as const
type Tone = keyof typeof TONE

const DOT = { bad: "bg-red-500", good: "bg-green-500", warn: "bg-amber-500" } as const

// Secondary conversion. The ads promise a free check, so the free check has to be the thing we
// can measure — asking a stranger to request a $499/mo service after two clicks is far too rare
// an event to tell us which keyword did the work.
const REPORT_CONVERSION = "AW-18160234884/GnV1COO4h-AcEITjvNND"
// "GEO check done": the quick check came back with the assistants' answers. Once per site per page,
// so the ads can be judged by the cost of one finished check. gtag runs under Consent Mode basic
// (app/layout.tsx): the call is queued and reaches Google only after "Accept".
const CHECK_CONVERSION = "AW-18160234884/jlHTCPW47qYdEITjvNND"
const checksCounted = new Set<string>()

function countCheck(domain: string | undefined) {
  const key = domain || "?"
  if (checksCounted.has(key)) return
  checksCounted.add(key)
  try {
    const w = window as unknown as { gtag?: (...args: unknown[]) => void; fbq?: (...args: unknown[]) => void }
    w.gtag?.("event", "conversion", { send_to: CHECK_CONVERSION })
    // Meta pixel: exists only after "Accept" (components/consent/ConsentedTrackers.tsx).
    w.fbq?.("track", "Lead", { content_name: "quick_check" })
  } catch {
    // Analytics never gets in the way.
  }
}

// How long the page follows an instant check before calling it failed. The VM keeps working, and a
// retry within a day returns its answers at once.
const TEASER_GIVE_UP_MS = 150_000

// The one error text /api/business/audit sends for a bad address; shown in the page's language.
const INVALID_ADDRESS = "That does not look like a public website address."

function track(event: string, props?: Record<string, unknown>) {
  try {
    navigator.sendBeacon("/api/track", JSON.stringify({ event, path: "/business", props: { ...entryProps(), ...props }, anon_id: localStorage.getItem("itg_anon") }))
  } catch {
    // Analytics never gets in the way.
  }
}

// geo_cta_seen: the offer was really on screen, once per place per page. "inline" is the email form under
// who was named instead, "overlay" the free-report card under the answer, "locked-row" the closed answers,
// "sticky" the phone bar. What the form did is geo_email_result (status: queued, exists, report_ip_used…),
// one per attempt, so set "inline" seen against that. geo_cta_click with those names counts clicks: the
// three that only scroll to the form ("overlay", "locked-row", "sticky") and "more-named", and "inline" for
// the Google or LinkedIn link under the form. The other clicks ("sample", "failed", "questions-failed",
// "limit", "busy") have no seen event.
const ctaSeen = new Set<string>()

function seenOnce(where: string, domain: string) {
  const key = `${window.location.pathname}|${where}`
  if (ctaSeen.has(key)) return
  ctaSeen.add(key)
  track("geo_cta_seen", { where, domain })
}

/** What the visitor typed, reduced to a bare domain for labels until the server says otherwise. */
function bareDomain(raw: string) {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split(/[/?#]/)[0]
}

/** Someone checking one of our own sites gets a wink instead of a check: no API is called for it. */
const OUR_SITES = new Set(["itgrows.ai", "magiscan.app"])
function isOurSite(raw: string) {
  return OUR_SITES.has(bareDomain(raw).replace(/:\d+$/, "").replace(/\.$/, ""))
}

// What goes to the check (27.10). Visitors typed their business name, asked a question or pasted a
// paragraph into the field. Only a website address is sent; anything else gets a hint under the
// field, worked out here, before any request.

/** One label of a host name, Latin or not (bäckerei.de, сайт.рф). */
const HOST_LABEL = "[a-z0-9\\u00a1-\\uffff](?:[a-z0-9\\u00a1-\\uffff-]{0,61}[a-z0-9\\u00a1-\\uffff])?"
/** A host name: labels, then an ending of letters (or its xn-- form). */
const HOST = `(?:${HOST_LABEL}\\.)+(?:[a-z\\u00a1-\\uffff]{2,63}|xn--[a-z0-9-]{1,59})`
/** The whole entry is a website address: a host with or without http(s)://, www., a port or a path. */
const ADDRESS = new RegExp(`^(?:https?:\\/\\/)?${HOST}\\.?(?::\\d{1,5})?(?:[/?#]\\S*)?$`, "i")
/** An address inside longer text, a URL or an email address included; group 1 is the host. */
const ADDRESS_INSIDE = `(?:^|[^a-z0-9\\u00a1-\\uffff.-])(?:https?:\\/\\/)?(${HOST})(?![a-z0-9\\u00a1-\\uffff-])`
/** File names look like addresses inside text (index.html, offer.pdf): never suggested. */
const FILE_ENDINGS = new Set(["html", "htm", "php", "asp", "aspx", "jsp", "pdf", "doc", "docx", "xls", "xlsx", "ppt", "pptx", "txt", "csv", "jpg", "jpeg", "png", "gif", "webp", "svg", "mp4", "zip", "js", "css", "json", "xml"])
/** Longer than this, an entry is never sent, only searched for an address. */
const MAX_ENTRY = 300

type Hint = { kind: "ending" | "question" | "didYouMean" | "invalid"; fill?: string }

/** The first address inside a piece of text, as a bare host (no www.), or "". */
function addressInside(text: string) {
  const re = new RegExp(ADDRESS_INSIDE, "gi")
  for (let m = re.exec(text); m; m = re.exec(text)) {
    const host = m[1].toLowerCase().replace(/^www\./, "")
    if (host.includes(".") && !FILE_ENDINGS.has(host.slice(host.lastIndexOf(".") + 1))) return host
  }
  return ""
}

/** An entry is sent when it is a website address; otherwise it gets a hint. null: nothing typed. */
function checkEntry(raw: string): { send: string } | { hint: Hint } | null {
  const text = raw.trim()
  if (!text) return null
  if (text.length <= MAX_ENTRY && ADDRESS.test(text)) return { send: text }
  const inside = addressInside(text.slice(0, 5000))
  if (inside) return { hint: { kind: "didYouMean", fill: inside } }
  const words = text.split(/\s+/)
  if (words.length >= 5 || /[?\uff1f]$/.test(text)) return { hint: { kind: "question" } }
  if (text.length > MAX_ENTRY || text.includes(".")) return { hint: { kind: "invalid" } }
  if (words.length > 1) return { hint: { kind: "ending" } }
  // One word without an ending, most often the business name: offer it with .com.
  const name = text
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/[^a-z0-9\u00a1-\uffff-]/g, "")
    .replace(/^-+|-+$/g, "")
  return { hint: name && name.length <= 63 ? { kind: "ending", fill: `${name}.com` } : { kind: "invalid" } }
}

/** `note`: an optional line under the form before any check (the home page shows none since 27.10:
 *  Kiryl asked for the line to go). */
export default function AuditForm({ note }: { note?: string } = {}) {
  const m = useT(ns)
  const v = useT(homeV2)
  const locale = useLocale()
  // The field is uncontrolled: what was typed or pasted before the page's script started stays in
  // it (27.10: a controlled field was emptied by hydration on slow phones), and every submit reads
  // the field itself.
  const inputId = useId()
  const hintId = useId()
  const [hint, setHint] = useState<Hint | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [data, setData] = useState<Audit | null>(null)
  const [ours, setOurs] = useState(false)
  const urlRef = useRef<HTMLInputElement>(null)
  const submitRef = useRef<HTMLButtonElement>(null)

  const [reportEmail, setReportEmail] = useState("")
  const [reportSent, setReportSent] = useState(false)
  const [reportBusy, setReportBusy] = useState(false)

  // Card A: the instant check of what ChatGPT and Perplexity answer.
  const [ai, setAi] = useState<TeaserView | null>(null)
  const [aiOn, setAiOn] = useState(false)
  const [leadSent, setLeadSent] = useState(false)
  const [aiDomain, setAiDomain] = useState("")
  const [aiStart, setAiStart] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const aiToken = useRef(0)
  const aiRef = useRef<HTMLDivElement>(null)
  const [aiInView, setAiInView] = useState(true)
  const [pillDone, setPillDone] = useState(false)
  // The account offer inside the card, and the locked rows. Until the observer says otherwise the
  // offer counts as on screen, so the phone bar never flashes up before the first measurement.
  const ctaRef = useRef<HTMLDivElement>(null)
  const reportRef = useRef<HTMLDivElement>(null)
  const lockedRef = useRef<HTMLDivElement>(null)
  const [ctaInView, setCtaInView] = useState(true)
  // The phone bar waits until the page sits still after a result: one that comes back at once (a site
  // checked in the last day) can land during the smooth scroll to the card, before the offer in it is on
  // screen, and the bar would flash up, and count as seen, for a moment.
  const [barReady, setBarReady] = useState(false)
  // Nor while the cookie banner is up (no choice yet, or its settings reopened): the banner covers the
  // bar completely, and an IntersectionObserver does not see what sits on top.
  const consent = useConsent()
  const cookieSettingsOpen = useSettingsOpen()
  const cookieBannerUp = consent === "unset" || consent === "unknown" || cookieSettingsOpen

  // A hint pushes the button down: on a phone it must not end up under the cookie banner (the
  // button's scroll margin keeps it clear of the banner).
  useEffect(() => {
    if (hint) submitRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" })
  }, [hint])

  // Card B starts folded: the assistants' answers are the news, the crawler check explains them.
  const [bOpen, setBOpen] = useState(false)

  const aiRunning = aiOn && (!ai || ai.status === "running")
  const aiFailed = ai?.status === "failed"
  const aiDone = ai?.status === "done"

  useEffect(() => {
    if (!aiRunning) return
    const t = setInterval(() => setElapsed(Math.round((Date.now() - aiStart) / 1000)), 1000)
    return () => clearInterval(t)
  }, [aiRunning, aiStart])

  useEffect(() => {
    const el = aiRef.current
    if (!el || typeof IntersectionObserver === "undefined") return
    const io = new IntersectionObserver(([entry]) => setAiInView(entry.isIntersecting), { threshold: 0.15 })
    io.observe(el)
    return () => io.disconnect()
  }, [aiOn])

  useEffect(() => {
    if (aiDone && aiInView) setPillDone(true)
  }, [aiDone, aiInView])

  // When the answers fail, the crawler check is all there is: open it, and offer a person's reply by
  // email. The detailed report itself needs an account (free once one is created, lib/geo-pricing.ts).
  useEffect(() => {
    if (aiFailed) setBOpen(true)
  }, [aiFailed])

  const shownDomain = ai?.domain || aiDomain
  // How long the page and then the result were on screen, and how far down they were read (no cookie, no id). The
  // result's time starts once its card is on screen: a visitor who scrolled away during the wait has not seen it.
  const [resultOn, setResultOn] = useState(false)
  useEffect(() => {
    if (!aiDone) setResultOn(false)
    else if (aiInView) setResultOn(true)
  }, [aiDone, aiInView])
  useAttention(resultOn ? "result" : aiOn ? null : "landing", resultOn ? shownDomain : undefined)
  const hasLocked = (ai?.locked?.length ?? 0) > 0

  useEffect(() => {
    if (!aiDone || typeof IntersectionObserver === "undefined") return
    const cta = ctaRef.current
    const report = reportRef.current
    const locked = lockedRef.current
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.target === cta) setCtaInView(e.isIntersecting)
          if (e.intersectionRatio >= 0.5) seenOnce(e.target === cta ? "inline" : e.target === report ? "overlay" : "locked-row", shownDomain)
        }
      },
      { threshold: [0, 0.5] }
    )
    if (cta) io.observe(cta)
    if (report) io.observe(report)
    if (locked) io.observe(locked)
    return () => io.disconnect()
  }, [aiDone, shownDomain])

  // Ready once there has been no scrolling for a moment after the result arrived.
  useEffect(() => {
    if (!aiDone) return
    let t: ReturnType<typeof setTimeout> | undefined
    const settle = () => {
      clearTimeout(t)
      t = setTimeout(() => {
        window.removeEventListener("scroll", settle)
        setBarReady(true)
      }, 700)
    }
    window.addEventListener("scroll", settle, { passive: true })
    settle()
    return () => {
      clearTimeout(t)
      window.removeEventListener("scroll", settle)
      setBarReady(false)
    }
  }, [aiDone])

  const barSeen = useCallback(() => seenOnce("sticky", shownDomain), [shownDomain])
  const signupHref = localePath(
    locale,
    `/signup?from=ai-check&site=${encodeURIComponent(shownDomain)}&callbackUrl=${encodeURIComponent(
      `/business/dashboard/visibility?site=${shownDomain}`
    )}`
  )

  function onCta(where: string) {
    handOff(shownDomain, ai?.summary?.named ?? null, ai?.summary?.of ?? null)
    track("geo_cta_click", { where, domain: shownDomain, named: ai?.summary?.named, of: ai?.summary?.of })
  }

  function onTrack(where: string) {
    track("geo_cta_click", { where, domain: shownDomain, named: ai?.summary?.named, of: ai?.summary?.of })
  }

  // 26.12.2026: the one-tap answer under the form. why: into (get into ChatGPT), who (see who AI names), other.
  function onWhy(why: string, domain: string) {
    track("geo_why", { why, domain, named: ai?.summary?.named, of: ai?.summary?.of })
  }

  function onEmailResult(status: string) {
    track("geo_email_result", { status, domain: shownDomain, named: ai?.summary?.named, of: ai?.summary?.of })
  }

  async function startTeaser(target: string) {
    const token = ++aiToken.current
    const t0 = Date.now()
    setAi(null)
    setLeadSent(false)
    setAiOn(true)
    setAiStart(t0)
    setElapsed(0)
    setPillDone(false)
    setCtaInView(true)
    const show = (v: TeaserView) => {
      if (aiToken.current === token) setAi(v)
    }
    let v: TeaserView
    try {
      const res = await fetch("/api/geo/teaser", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: target }),
      })
      v = (await res.json()) as TeaserView
      if (!v?.status) v = { status: "failed", error: "check_failed" }
    } catch {
      v = { status: "failed", error: "check_failed" }
    }
    show(v)
    while (aiToken.current === token && v.status === "running" && v.id) {
      if (Date.now() - t0 > TEASER_GIVE_UP_MS) {
        v = { ...v, status: "failed", error: "check_failed" }
        show(v)
        break
      }
      await new Promise((r) => setTimeout(r, 2000))
      try {
        const res = await fetch(`/api/geo/teaser?id=${v.id}`, { cache: "no-store" })
        const next = (await res.json()) as TeaserView
        if (next?.status) v = { ...next, id: next.id ?? v.id }
      } catch {
        // A dropped poll is not a failed check; ask again.
      }
      show(v)
    }
    if (aiToken.current !== token) return
    if (v.status === "done") {
      // For the pricing block further down, which reads it when it comes into view. Not the sign-up
      // hand-over: the cabinet follows that one (lib/geo-handoff.ts).
      rememberChecked(v.domain || bareDomain(target), v.summary?.named ?? null, v.summary?.of ?? null)
      track("geo_teaser_done", { domain: v.domain, named: v.summary?.named, of: v.summary?.of, with_names: v.summary?.withNames, ms: Date.now() - t0 })
      countCheck(v.domain)
    } else {
      track("geo_teaser_failed", { domain: v.domain ?? bareDomain(target), error: v.error, ms: Date.now() - t0 })
    }
  }

  async function requestReport(e: React.FormEvent) {
    e.preventDefault()
    if (!reportEmail.includes("@") || reportBusy || !data) return
    setReportBusy(true)
    try {
      const res = await fetch("/api/business/audit/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: reportEmail, site: data.site, audit: data }),
      })
      if (res.ok) {
        try {
          const w = window as unknown as { gtag?: (...args: unknown[]) => void }
          w.gtag?.("event", "conversion", { send_to: REPORT_CONVERSION })
        } catch {
          // Never let reporting break the confirmation.
        }
        setReportSent(true)
      }
    } catch {
      // Silent: the audit result is already on screen and is the thing they came for.
    } finally {
      setReportBusy(false)
    }
  }

  function run(e?: React.FormEvent) {
    e?.preventDefault()
    void check(urlRef.current?.value ?? "")
  }

  // A tap on the button, or Enter, before the page's script has started: React keeps that submit
  // and hands it to the form's action once the page is live (React 19). From then on onSubmit (run)
  // takes every submit and this never runs. React resets the form after an action, so the typed text
  // becomes the field's default first and survives the reset.
  function replay(form: FormData) {
    const el = urlRef.current
    const raw = el?.value || String(form.get("site") ?? "")
    if (el) el.defaultValue = raw
    void check(raw)
  }

  // "Use smithplumbing.com" / "Use smith.com": the suggestion goes into the field; the visitor sends it.
  function takeSuggestion(value: string) {
    if (urlRef.current) urlRef.current.value = value
    setHint(null)
  }

  async function check(raw: string) {
    if (busy) return
    const entry = checkEntry(raw)
    if (!entry) {
      urlRef.current?.focus()
      return
    }
    if ("hint" in entry) {
      setError("")
      setHint(entry.hint)
      return
    }
    setHint(null)
    const url = entry.send
    if (isOurSite(url)) {
      // No check, no API call, no tracking: a friendly card where the results would be.
      aiToken.current++
      setAiOn(false)
      setAi(null)
      setError("")
      setData(null)
      setOurs(true)
      setTimeout(() => {
        urlRef.current?.focus()
        urlRef.current?.select()
      }, 0)
      return
    }
    setOurs(false)
    setBusy(true)
    setError("")
    setData(null)
    setBOpen(false)
    setAiDomain(bareDomain(url))
    track("geo_check_start", { domain: bareDomain(url) })
    void startTeaser(url)
    // One scroll, to the answers, and never again: the page must not jump while people read.
    setTimeout(() => aiRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 120)
    try {
      const res = await fetch("/api/business/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      })
      const j = (await res.json()) as Audit & { error?: string }
      if (!res.ok || j.error) setError(j.error === INVALID_ADDRESS ? m.invalidAddress : (j.error ?? m.failed))
      else setData(j)
    } catch {
      setError(m.failed)
    } finally {
      setBusy(false)
    }
  }

  function otherUrl() {
    urlRef.current?.focus()
    urlRef.current?.select()
    urlRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })
  }

  // An unreachable result carries only { site, unreachable } — reading robots, liveFetch or surface
  // off it would throw and take the whole page down (it did: booba.net, 23 Oct).
  const blocked =
    data && !data.unreachable
      ? [
          ...data.robots.bots.filter((b) => b.verdict === "blocked").map((b) => b.bot),
          ...data.liveFetch.filter((b) => b.blocked).map((b) => b.bot),
        ]
      : []
  const answers = data && !data.unreachable ? (data.surface?.answerPages ?? 0) : 0
  // A sitemap that did not answer: the counts say nothing, so none is claimed.
  const mapsRead = !data || data.unreachable || data.surface?.read !== false
  const showEmailCapture = aiFailed

  return (
    <div className="max-w-2xl mx-auto text-left">
      {/* 09.12.2026 copy and design pass (8_copy_design.md block 1): the field and the site's one main button, one under
          the other, and one line under them; the field's label is for screen readers only. */}
      <form action={replay} onSubmit={run}>
        <label htmlFor={inputId} className="sr-only">
          {v.inputLabel}
        </label>
        <div className="flex flex-col gap-3">
          <input
            ref={urlRef}
            id={inputId}
            name="site"
            data-geo-check-site=""
            type="text"
            inputMode="url"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            autoComplete="url"
            enterKeyHint="go"
            onChange={() => setHint(null)}
            placeholder={m.placeholder}
            aria-describedby={hint ? hintId : undefined}
            className="h-14 rounded-xl border border-black/15 bg-white px-4 text-lg text-[#1b1916] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-400"
          />
          {/* Under the field, above the button. */}
          {hint && (
            <div id={hintId} role="status" className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <p className="text-sm text-slate-700">
                {hint.kind === "ending"
                  ? m.hintEnding
                  : hint.kind === "question"
                    ? m.hintQuestion
                    : hint.kind === "didYouMean"
                      ? m.hintDidYouMean(hint.fill ?? "")
                      : m.invalidAddress}
              </p>
              {hint.fill && (
                <button
                  type="button"
                  onClick={() => takeSuggestion(hint.fill ?? "")}
                  className="rounded-lg border border-violet-200 bg-violet-50 hover:bg-violet-100 px-3 py-1.5 text-sm font-semibold text-violet-700 transition-colors"
                >
                  {m.hintUse(hint.fill)}
                </button>
              )}
            </div>
          )}
          <button
            ref={submitRef}
            type="submit"
            disabled={busy || aiRunning}
            className={`scroll-mb-24 ${MAIN_BUTTON} sm:w-full gap-2 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            {busy || aiRunning ? (
              <>
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                {m.checking}
              </>
            ) : (
              v.cta
            )}
          </button>
        </div>
        <p className="mt-2.5 text-center text-sm text-slate-500">{v.underButton}</p>
        {error && <p className="text-sm text-red-600 mt-3">{error}</p>}
      </form>
      {note && !aiOn && !data && <p className="text-xs text-slate-500 mt-3 text-center">{note}</p>}
      {/* A launch reward won on the website's wheel, before a check: what it is, until when, what
          claims it (a signed-out visitor whose browser holds one; components/geo/GuestRewardNote.tsx).
          Once a check runs, its account offer says it instead (AiAnswers). */}
      {!aiOn && !data && <GuestRewardNote where="check" className="mt-3" />}

      {ours && (
        <div role="status" className="mt-5 rounded-2xl border border-violet-200 bg-violet-50/70 px-5 py-5 text-center">
          <p className="font-extrabold text-base sm:text-lg leading-snug text-[#1b1916]">{m.oursTitle}</p>
          <p className="text-sm text-slate-600 mt-1.5">
            {m.oursTry} <span aria-hidden className="text-violet-600 font-bold">↑</span>
          </p>
        </div>
      )}

      {aiOn && (
        <div ref={aiRef} className="mt-5 scroll-mt-24">
          <AiAnswers
            view={ai}
            domain={aiDomain}
            elapsed={elapsed}
            signupHref={signupHref}
            onCta={onCta}
            onTrack={onTrack}
            onWhy={onWhy}
            onEmailResult={onEmailResult}
            onLeadSent={() => setLeadSent(true)}
            onRetry={() => void run()}
            onOtherUrl={otherUrl}
            ctaRef={ctaRef}
            reportRef={reportRef}
            lockedRef={lockedRef}
          />
        </div>
      )}

      {data?.unreachable && (
        <div className="mt-5 bg-white border border-black/10 rounded-2xl overflow-hidden">
          <div className="px-5 py-6 text-center bg-red-50 border-b border-red-200">
            <div className="text-3xl mb-2">🚧</div>
            <div className="font-extrabold text-base sm:text-lg leading-snug">{m.unreachableTitle(data.site)}</div>
          </div>
          <div className="p-5">
            <p className="text-sm text-slate-600 leading-relaxed mb-4">{m.unreachableBody}</p>
            <LocaleLink
              href="/#apply"
              className="block w-full text-center rounded-xl border border-black/10 bg-white hover:bg-[#f8f7f6] text-[#1b1916] px-6 py-3.5 text-sm font-semibold"
            >
              {m.talkToUs}
            </LocaleLink>
          </div>
        </div>
      )}

      {data && !data.unreachable && (
        <div className="mt-5 bg-white border border-black/10 rounded-2xl overflow-hidden">
          <div className="px-5 pt-4">
            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{m.crawlersEyebrow}</p>
          </div>
          {/* Verdict */}
          <div
            className={`mx-4 mt-3 rounded-xl px-5 py-5 text-center border ${
              blocked.length ? "bg-red-50 border-red-200" : "bg-amber-50 border-amber-200"
            }`}
          >
            <div className="text-3xl mb-1">{blocked.length ? "⛔" : "⚠️"}</div>
            <div className="font-extrabold text-base sm:text-lg leading-snug">
              {blocked.length
                ? m.turningAway(blocked.join(", "))
                : !mapsRead
                  ? m.sitemapNotRead
                  : answers === 0
                    ? m.nothingToQuote
                    : m.canBeQuoted(answers, data.surface.urlCount)}
            </div>
            <div className="text-xs text-slate-500 mt-1">{data.site}</div>
          </div>

          {/* The gap */}
          <div className="grid grid-cols-2 gap-2.5 p-4">
            <div className="bg-[#f8f7f6] rounded-xl p-4 text-center">
              <div className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#1b1916]">
                {!mapsRead ? "—" : `${data.surface.isFloor ? "≥" : ""}${formatNumber(locale, data.surface.urlCount)}`}
              </div>
              <div className="text-[10px] sm:text-xs text-slate-600 mt-1 leading-tight">{m.pagesReach(data.surface.partial)}</div>
            </div>
            <div className={`rounded-xl p-4 text-center ${!mapsRead ? "bg-[#f8f7f6]" : answers === 0 ? "bg-red-50" : "bg-amber-50"}`}>
              <div className={`text-3xl sm:text-4xl font-extrabold tracking-tight ${!mapsRead ? "text-[#1b1916]" : answers === 0 ? "text-red-600" : "text-amber-600"}`}>
                {mapsRead ? formatNumber(locale, answers) : "—"}
              </div>
              <div className="text-[10px] sm:text-xs text-slate-600 mt-1 leading-tight">{m.answerAQuestion}</div>
            </div>
          </div>

          {/* A robots.txt rule closing pages of the sitemap: the trap that looks harmless */}
          {(() => {
            const hit = (data.pathBlocks ?? []).filter((b) => b.blocked > 0)
            if (!hit.length) return null
            return (
              <div className="mx-4 mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
                <b>{m.robotsCloses(Math.max(...hit.map((h) => h.blocked)), hit[0].checked, hit.map((h) => h.bot).join(", "))}</b>
                {hit[0].rules[0] && <> {m.ruleNote(hit[0].rules[0].rule)}</>}{" "}
                <a href={localePath(locale, "/business/ai-crawler-checker")} className="underline">{m.details}</a>
              </div>
            )
          })()}

          {/* Bots, at a glance */}
          <div className="px-4 pb-4 flex flex-wrap gap-2">
            {data.robots.bots.map((b) => {
              const live = data.liveFetch.find((l) => l.bot === b.bot)
              const tone: Tone = b.verdict === "blocked" || live?.blocked ? "bad" : b.verdict === "allowed" || (b.verdict === "wildcard" && live?.status === 200) ? "good" : "warn"
              return (
                <span key={b.bot} className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full border ${TONE[tone]}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${DOT[tone]}`} />
                  {b.bot}
                </span>
              )
            })}
          </div>

          <div className="px-4 pb-4">
            <button
              type="button"
              onClick={() => setBOpen((o) => !o)}
              className="w-full text-sm font-semibold text-violet-700 hover:text-violet-600 py-2"
              aria-expanded={bOpen}
            >
              {bOpen ? m.hideDetails : m.showDetails}
            </button>
          </div>

          {bOpen && (
            <>
              <div className="px-5 pb-4">
                {mapsRead && <p className="text-sm text-slate-700 leading-relaxed">{m.answerPagesExplain(answers)}</p>}
              </div>

              {/* Per-bot access */}
              <div className="px-4 pb-4 space-y-2">
                {data.robots.bots.map((b) => {
                  const live = data.liveFetch.find((l) => l.bot === b.bot)
                  const tone: Tone = b.verdict === "blocked" || live?.blocked ? "bad" : b.verdict === "allowed" || (b.verdict === "wildcard" && live?.status === 200) ? "good" : "warn"
                  const text =
                    b.verdict === "blocked"
                      ? m.verdictBlocked
                      : live?.blocked
                      ? m.verdictRefused(live.status)
                      : b.verdict === "allowed"
                      ? m.verdictAllowed
                      : m.verdictWildcard
                  return (
                    <div key={b.bot} className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl bg-[#f8f7f6]">
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span className={`w-2 h-2 rounded-full shrink-0 ${DOT[tone]}`} />
                        <span className="font-semibold text-sm truncate">{b.bot}</span>
                      </span>
                      <span className={`shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-full border ${TONE[tone]}`}>{text}</span>
                    </div>
                  )
                })}
              </div>

              <div className="px-5 pb-2">
                <p className="text-[11px] text-slate-500 leading-relaxed">{m.noLogs}</p>
              </div>
            </>
          )}

          <div className="px-5 pt-2 pb-5">
            {showEmailCapture &&
              (reportSent ? (
                <div className="rounded-xl bg-green-50 border border-green-200 p-4 text-center mb-3">
                  <p className="text-sm font-semibold text-green-800">{m.gotIt}</p>
                  <p className="text-xs text-green-700 mt-1 leading-relaxed">{m.gotItBody}</p>
                </div>
              ) : (
                <form onSubmit={requestReport} className="mb-4">
                  <p className="text-sm font-semibold mb-1">{m.wantPerson}</p>
                  <p className="text-xs text-slate-500 mb-3 leading-relaxed">{m.wantPersonBody}</p>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="email"
                      value={reportEmail}
                      onChange={(e) => setReportEmail(e.target.value)}
                      placeholder={m.emailPlaceholder}
                      aria-label={m.emailLabel}
                      className="flex-1 rounded-xl border border-black/15 bg-white px-4 py-3 text-sm text-[#1b1916] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-400"
                    />
                    <button
                      type="submit"
                      disabled={reportBusy || !reportEmail.includes("@")}
                      className="px-5 py-3 rounded-xl bg-[#1b1916] hover:bg-[#33302c] disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors whitespace-nowrap"
                    >
                      {reportBusy ? m.sending : m.writeToMe}
                    </button>
                  </div>
                </form>
              ))}

            <LocaleLink
              href="/#geo-pricing"
              className="block w-full text-center rounded-xl border border-black/10 bg-white hover:bg-[#f8f7f6] text-[#1b1916] px-6 py-3.5 text-sm font-semibold"
            >
              {m.fixCta}
            </LocaleLink>
          </div>
        </div>
      )}

      {/* The pill brings a reader who scrolled away back to the offer, not to the score. */}
      {aiDone && !aiInView && !pillDone && (
        <button
          type="button"
          onClick={() =>
            ctaRef.current
              ? ctaRef.current.scrollIntoView({ behavior: "smooth", block: "center" })
              : aiRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
          }
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 rounded-full bg-[#1b1916] text-white text-sm font-semibold px-5 py-3 shadow-xl"
        >
          {m.readyPill}
        </button>
      )}

      {/* Phones: once the answers have been on screen, the way in stays at hand while the offer in
          the card is scrolled away. Not with the pill (one thing pinned at a time), not before the page
          has settled after the result, and not under the cookie banner. */}
      {aiDone && pillDone && barReady && hasLocked && !ctaInView && !cookieBannerUp && !leadSent && (
        <OpenAnswersBar
          href={`#${REPORT_FORM_ID}`}
          label={v.stepsSend}
          onClick={(e) => {
            e.preventDefault()
            onTrack("sticky")
            goToReportForm()
          }}
          onSeen={barSeen}
        />
      )}
    </div>
  )
}
