import { firstStep } from "@/lib/geo-first-step"
import { LADDER_USD } from "@/lib/geo-pricing"
import { NextRequest, NextResponse } from "next/server"
import { Resend } from "resend"
import { db } from "@/lib/db"
import { sql } from "drizzle-orm"
import { vmAuthorized, ENGINE_LABEL, ENGINE_ORDER, unsubscribeUrl, type ResultRow, type RunSummary } from "@/lib/geo-check"
import { clientOwnsSql } from "@/lib/geo-role"

// Called by the VM worker when a day-0 or weekly report is ready. Emails each follower of the site
// who followed before the report finished and has not been told about this run yet — anyone who
// follows later sees it in the cabinet straight away. The day-0 email is the answer to their own
// sign-up and always goes. The weekly re-check is part of the plan, so weekly mail goes only to a
// follower who pays the plan for the site or is a client we set up by hand with the site connected
// (geo_clients, lib/geo-role.ts), and has not unsubscribed.
// The detailed report is free since 27 Oct 2026 and opens whole in the cabinet. A client's day-0 email gives
// the count per assistant and links the report. Since 22 Nov 2026 (Venture OS task 74) a follower not on
// the plan gets one short email: the count, the list of who is named instead of them, the report link and
// two ways in: book 15 minutes, or reply START (we answer with the invoice). No method, no per-assistant
// breakdown, and no second email: nothing else is sent after it (geo_report_email marks it sent once).
// The VM authenticates with its API token.

export const dynamic = "force-dynamic"
export const maxDuration = 60

const APP = "https://www.itgrows.ai"
const OWNER = "kiryl.sidarchuk@gmail.com"
const REPORT = `${APP}/business/dashboard/visibility`

type Row = Record<string, unknown>
const rows = (r: unknown): Row[] => (Array.isArray(r) ? (r as Row[]) : ((r as { rows?: Row[] }).rows ?? []))
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!))
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s)

interface WeeklySummary extends RunSummary {
  previous?: { kind: string; named: number; of: number }
  changes?: (
    | { type: "new"; engine: string; q: string }
    | { type: "lost"; engine: string; q: string }
    | { type: "rival"; name: string; count: number }
  )[]
}

const wrap = (body: string, footer = "") => `<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;font-size:15px;line-height:1.6;color:#1b1916;max-width:560px">
${body}
<p>— Kiryl<br><span style="color:#888">ItGrows</span></p>
${footer}
</div>`

const button = (label: string, href = REPORT) =>
  `<p style="margin:22px 0"><a href="${href}" style="display:inline-block;background:#7c3aed;color:#ffffff;text-decoration:none;font-weight:600;padding:12px 20px;border-radius:10px">${label}</a></p>`

function readyEmail(
  first: string,
  domain: string,
  business: string,
  questions: number,
  samples: number,
  s: RunSummary,
  client: boolean,
  accountSource: string | null = null,
  results: ResultRow[] = [],
  site: SiteAudit | null = null
) {
  const who = esc(business || domain)
  const href = `${REPORT}?site=${encodeURIComponent(domain)}`
  const subject = `${domain}: named in ${s.named} of ${s.of} AI answers`
  if (!client) return leadEmail(first, domain, who, questions, s, href, subject, accountSource, results, site)
  const perEngine = ENGINE_ORDER.filter((e) => s.engines[e])
    .map((e) => `${ENGINE_LABEL[e]} ${s.engines[e].named}/${s.engines[e].of}`)
    .join(" &nbsp;·&nbsp; ")
  const rivals = s.named_instead.slice(0, 2)
  const source = s.sources?.[0]
  const html = wrap(`<p>Hi ${esc(first)},</p>
<p>Your AI visibility report for <strong>${esc(domain)}</strong> is ready. We asked ChatGPT, Claude, Gemini and Perplexity ${questions} questions your buyers ask, ${samples === 1 ? "once each" : `${samples} times each`}.</p>
<div style="background:#f8f7f6;border-radius:12px;padding:16px 18px;margin:18px 0">
  <div style="font-size:30px;font-weight:800;line-height:1.1;color:#7c3aed">${s.named} <span style="color:#94a3b8;font-size:18px">of ${s.of}</span></div>
  <div style="color:#555;font-size:13px;margin-top:2px">answers named ${who}</div>
  <div style="margin-top:10px;font-size:13px;color:#333">${perEngine}</div>
</div>
${rivals.length ? `<p style="font-size:14px">Named instead: ${rivals.map((r) => `<strong>${esc(r.name)}</strong> (${r.count})`).join(", ")}.</p>` : ""}
${source ? `<p style="font-size:14px">Most-cited site in your field: <strong>${esc(source.domain)}</strong> (${source.count} answers).</p>` : ""}
${button("See every answer →", href)}
<p style="color:#555;font-size:13px">We re-check every two weeks and tell you what changed.</p>`)
  return { subject, html }
}

/** What the crawl of the site found (geo_audit, app/api/business/audit/route.ts), the newest one. */
interface SiteAudit {
  urlCount?: number
  answerPages?: number
  blocked?: string[]
  read?: boolean
  isFloor?: boolean
  sitemapKind?: string
  pageRead?: boolean
  words?: number
  /** The question the instant check showed as step 1. */
  step?: string
}

/** Step 3: the first thing to change on this very site. Only what the crawl saw; when it saw nothing wrong, it says so. */
function siteStep(a: SiteAudit | null): string {
  const t = "<strong>Change this on your site first.</strong>"
  const crawled = a?.urlCount !== undefined
  const n = Number(a?.urlCount ?? 0)
  const answers = Number(a?.answerPages ?? 0)
  const words = Number(a?.words ?? NaN)
  if (!a || !crawled) return `${t} Make sure every service and every town you work in has a page of its own. AI quotes pages, not menus.`
  if (a.blocked?.length)
    return `${t} Your robots.txt keeps ${a.blocked.slice(0, 3).map(esc).join(", ")} out, so ${a.blocked.length > 1 ? "they" : "it"} cannot read your pages. Ask whoever runs your site to remove that rule.`
  if (a.pageRead && words < 150)
    return `${t} The page we opened gives a robot only ${words} words to read. Put what you do, where and for whom in plain text on it.`
  if (a.read && a.sitemapKind === "none")
    return `${t} We found no sitemap. Add one, so search engines and AI find every page you have.`
  if (a.read && n > 0 && answers === 0)
    return `${t} We looked at ${a.isFloor ? "at least " : ""}${n} page addresses and none looks like an answer to a customer's question. Start with the one in step 1.`
  if (a.read && n > 0 && answers / n < 0.2)
    return `${t} Of ${a.isFloor ? "at least " : ""}${n} page addresses only ${answers} ${answers === 1 ? "looks like an answer" : "look like answers"} to a customer's question. Add more, one question to a page.`
  return `${t} We saw nothing that keeps AI out of it. So put your time into steps 1 and 2.`
}

/** The one email after a new report. 09.12.2026 rebuild (7_funnel.md part 3): a short letter from Kiryl, no buttons and
 *  no START: who is named instead, three steps for this site, the report link, and "reply yes". The reply goes to
 *  OWNER, the inbox agent-warm reads. Plain words, no dashes or colons in the sentences (decision №11).
 *  26.12.2026: the check's screen shows step 1 and promises steps 2 and 3 for this very site, so both come from its own
 *  data: the sites the answers quoted, and what the crawl of the site found (until then step 3 was the same for all). */
function leadEmail(
  first: string,
  domain: string,
  who: string,
  questions: number,
  s: RunSummary,
  href: string,
  subject: string,
  accountSource: string | null,
  results: ResultRow[],
  site: SiteAudit | null
) {
  // Real names from this report only: no blanks, no repeats, at most 3.
  const seen = new Set<string>()
  const rivals = [...s.named_instead]
    .sort((a, b) => b.count - a.count)
    .filter((r) => {
      const k = String(r.name ?? "").trim().toLowerCase()
      if (!k || seen.has(k) || !(r.count > 0)) return false
      seen.add(k)
      return true
    })
    .slice(0, 3)
  const host = (d: string) => d.toLowerCase().replace(/^www\./, "")
  const own = host(domain)
  const quoted = (s.sources ?? [])
    .map((x) => ({ ...x, domain: host(x.domain) }))
    .filter((x) => x.domain && x.domain !== own && !x.domain.endsWith("." + own) && !/(^|\.)google\.[a-z.]+$/.test(x.domain) && !/(^|\.)bing\.com$/.test(x.domain))
  // Only places a business can get onto: directories, marketplaces and review sites, best-of roundups, the press and
  // communities (an official body, an encyclopedia or a competitor's own site is not one).
  const places = quoted.filter((x) => ["directory", "marketplace", "roundup", "news", "community"].includes(x.type)).slice(0, 3)
  // The question the check's screen gave as step 1; without one, a question of this report where someone else was named.
  const q1 = site?.step ?? firstStep(results, domain)?.q ?? results[0]?.q ?? ""
  const zeroWithRival = s.named === 0 && rivals.length > 0
  // 09.12.2026 copy and design pass (8_copy_design.md block 9).
  const subj = zeroWithRival ? `${domain}: AI names ${rivals[0].name}, not you` : subject
  const and = (l: string[]) => (l.length > 1 ? `${l.slice(0, -1).join(", ")} and ${l[l.length - 1]}` : (l[0] ?? ""))
  const strong = (d: string) => `<strong>${esc(d)}</strong>`
  const top = quoted.filter((x) => !places.includes(x)).slice(0, 2)
  const steps = [
    q1
      ? `<strong>Answer this on your site.</strong> \u201c${esc(cut(q1, 140))}\u201d Give it a page of its own, with the answer in the first lines.`
      : "<strong>Answer your customers\u2019 questions on your site.</strong> One page for each question, with the answer in the first lines.",
    places.length
      ? `<strong>Get onto the sites AI reads in your field.</strong> It quoted ${and(places.map((x) => strong(x.domain)))}. Check that you are listed there and that your name, services and town are right.`
      : `<strong>Get onto the sites AI reads in your field.</strong> For you we saw it quote no directory or review site to join.${
          top.length ? ` It read sites like ${and(top.map((x) => strong(x.domain)))}.` : ""
        } So your own pages matter most, and step 1 comes first.`,
    siteStep(site),
  ]
  const names = rivals.map((r) => esc(r.name))
  const list = and(names)
  void who
  const html = `<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;font-size:15px;line-height:1.6;color:#1b1916;max-width:560px">
<p>Hi ${esc(first)},</p>
<p>I asked ChatGPT, Claude, Gemini and Perplexity ${questions} questions your customers ask. ${esc(domain)} came up in <strong>${s.named} of ${s.of}</strong> answers.${
    list ? ` They ${s.named === 0 ? "named" : "also named"} ${list}${s.named === 0 ? " instead" : ""}.` : ""
  }</p>
<p style="margin-bottom:4px">Three steps for your site</p>
<ol style="margin-top:0;padding-left:20px">${steps.map((x) => `<li style="margin-bottom:8px">${x}</li>`).join("")}</ol>
<p>Every answer is in your <a href="${href}" style="color:#7c3aed;font-weight:600">report</a>.</p>
<p>Want me to look at your site and say how to do step 1? Just reply yes. The full 90-day plan, why AI names others and a 30-minute review come with our <a href="${APP}/pay/audit?utm_source=report-email&lang=en&site=${encodeURIComponent(domain)}" style="color:#7c3aed;font-weight:600">AI Visibility Audit</a> (${LADDER_USD.audit}).</p>
<p>Kiryl<br><span style="color:#888">Founder, ItGrows</span></p>
${accountSource === "meta_form" || accountSource === "site_email" ? `<p style="font-size:12px;color:#777">You asked for this report ${accountSource === "meta_form" ? "through our form on Facebook or Instagram" : "on our site"}, so we opened an account for this email. To open the report, enter this email on the next screen and we'll send you a one-time code.</p>` : ""}
</div>`
  return { subject: subj, html, lead: true }
}

function weeklyEmail(first: string, domain: string, business: string, s: WeeklySummary, unsub: string) {
  const who = esc(business || domain)
  const prev = s.previous
  const prevText = prev ? ` (${prev.kind === "baseline" ? "day 0, same questions" : "last check"}: ${prev.named})` : ""
  const lines = (s.changes ?? []).slice(0, 2).map((c) =>
    c.type === "new"
      ? `${ENGINE_LABEL[c.engine]} now names you for “${esc(cut(c.q, 60))}”`
      : c.type === "lost"
        ? `${ENGINE_LABEL[c.engine]} no longer names you for “${esc(cut(c.q, 60))}”`
        : `${esc(c.name)} newly named instead of you, in ${c.count} answers`
  )
  const subject = `${domain} in AI answers, latest check: ${s.named} of ${s.of}`
  const html = wrap(
    `<p>Hi ${esc(first)},</p>
<p>In this check the assistants named ${who} in <strong>${s.named} of ${s.of}</strong> answers${prevText}.</p>
${lines.length ? `<p style="margin-bottom:4px"><strong>What changed</strong></p><ul style="margin-top:0;padding-left:18px">${lines.map((l) => `<li>${l}</li>`).join("")}</ul>` : "<p>No changes since the last check.</p>"}
<p style="color:#555;font-size:13px">One check is noise; the average of the last 4 checks is the signal.</p>
${button("See details →", `${REPORT}?site=${encodeURIComponent(domain)}`)}`,
    `<p style="font-size:12px;color:#999;margin-top:24px">You get this after each check because you follow ${esc(domain)} on ItGrows. <a href="${unsub}" style="color:#999">Unsubscribe</a></p>`
  )
  return { subject, html }
}

export async function POST(req: NextRequest) {
  if (!vmAuthorized(req.headers.get("authorization"))) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 })
  }
  const body = (await req.json().catch(() => ({}))) as { run_id?: string; user_id?: string }
  const runId = String(body.run_id ?? "")
  // /api/geo/report-request: an account that followed a site whose report already exists gets it, alone.
  const onlyUser = /^[0-9a-f-]{36}$/i.test(String(body.user_id ?? "")) ? String(body.user_id) : ""
  if (!/^[0-9a-f-]{36}$/i.test(runId)) return NextResponse.json({ error: "bad_run" }, { status: 400 })

  const [run] = rows(
    await db.execute(sql`
      SELECT r.kind, r.status, r.summary, r.results, r.samples, jsonb_array_length(r.questions) AS n_questions,
             s.id AS site_id, s.domain, s.profile->>'business_name' AS business
      FROM geo_runs r JOIN geo_sites s ON s.id = r.site_id
      WHERE r.id = ${runId}::uuid`)
  )
  if (!run || run.status !== "done" || run.kind === "teaser" || !run.summary) {
    return NextResponse.json({ ok: false, reason: "not_ready" })
  }
  const weekly = run.kind === "weekly"

  const people = rows(
    await db.execute(sql`
      SELECT * FROM (
        SELECT u.id, u.email, u.name, u.source, f.id AS follow_id, f.email_weekly,
               (f.plan = 'paid' OR ${clientOwnsSql(sql.raw("u.id"), sql`${String(run.domain)}`)}) AS client
        FROM geo_follows f
        JOIN users u ON u.id::text = f.user_id
        JOIN geo_runs r ON r.id = ${runId}::uuid AND (f.created_at <= r.finished_at OR u.id::text = ${onlyUser})
        WHERE f.site_id = ${run.site_id}
      ) u
      WHERE (${!weekly} OR (u.email_weekly AND u.client))
        AND (${onlyUser} = '' OR u.id::text = ${onlyUser})
        AND NOT EXISTS (SELECT 1 FROM analytics_events e
                        WHERE e.event = 'geo_report_email' AND e.user_id = u.id AND e.props->>'run' = ${runId})`)
  )

  // Steps 1 and 3 of the lead email: the question the check's screen showed, and what the crawl of the site found.
  // Nothing on record (or an error) leaves the report's own question and the general advice.
  const site = String(run.domain ?? "").toLowerCase().split("#")[0].replace(/^www\./, "")
  const newest = async (q: ReturnType<typeof sql>) => (weekly ? null : await db.execute(q).then((r) => rows(r)[0] ?? null).catch(() => null))
  const audit = (await newest(sql`
    SELECT props FROM analytics_events
    WHERE event = 'geo_audit' AND created_at > now() - interval '30 days' AND props->>'site' IN (${site}, ${"www." + site})
      AND props->>'unreachable' IS NULL
    ORDER BY created_at DESC LIMIT 1`)) as { props?: SiteAudit } | null
  const teaser = (await newest(sql`
    SELECT results FROM geo_runs
    WHERE site_id = ${run.site_id} AND kind = 'teaser' AND status = 'done' AND created_at > now() - interval '7 days'
    ORDER BY created_at DESC LIMIT 1`)) as { results?: ResultRow[] } | null
  const crawled: SiteAudit = {
    ...(audit?.props ?? {}),
    step: Array.isArray(teaser?.results) ? firstStep(teaser.results, site)?.q : undefined,
  }

  const resend = new Resend(process.env.RESEND_API_KEY)
  let sent = 0
  let failed = 0
  for (const p of people) {
    // An account opened from just an email has no name yet: its "name" is the address before the @.
    const first = (p.source === "site_email" ? "" : String(p.name ?? "").trim().split(/\s+/)[0]) || "there"
    const unsub = unsubscribeUrl(String(p.follow_id))
    const mail: { subject: string; html: string; lead?: boolean } = weekly
      ? weeklyEmail(first, String(run.domain), String(run.business ?? ""), run.summary as WeeklySummary, unsub)
      : readyEmail(
          first,
          String(run.domain),
          String(run.business ?? ""),
          Number(run.n_questions ?? 20),
          Number(run.samples ?? 3),
          run.summary as RunSummary,
          p.client === true,
          (p.source as string | null) ?? null,
          Array.isArray(run.results) ? (run.results as ResultRow[]) : [],
          crawled
        )
    try {
      // Resend answers an error instead of throwing it.
      const { error } = await resend.emails.send({
        // The lead letter comes from Kiryl by name (09.12.2026 rebuild); replies go to OWNER either way.
        from: mail.lead ? "Kiryl at ItGrows <noreply@itgrows.ai>" : "ItGrows.ai <noreply@itgrows.ai>",
        to: String(p.email),
        replyTo: OWNER,
        subject: mail.subject,
        html: mail.html,
        ...(weekly ? { headers: { "List-Unsubscribe": `<${unsub}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } } : {}),
      })
      if (error) throw new Error(error.message)
      await db.execute(sql`
        INSERT INTO analytics_events (user_id, event, path, props)
        VALUES (${p.id as string}, 'geo_report_email', '/business/dashboard/visibility',
                ${JSON.stringify({ run: runId, domain: run.domain, kind: run.kind })}::jsonb)`)
      sent++
    } catch (err) {
      console.error("[geo-notify] send failed:", err)
      failed++
    }
  }
  // Not 200 when someone is still owed the email: the VM tries again (those already sent are recorded and
  // skipped) and then tells Kiryl.
  if (failed) return NextResponse.json({ ok: false, sent, failed }, { status: 502 })
  return NextResponse.json({ ok: true, sent })
}
