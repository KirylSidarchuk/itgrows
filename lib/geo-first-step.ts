import type { EngineAnswer, ResultRow } from "@/lib/geo-check"

const anyNamed = (r: ResultRow) => Object.values(r.engines).some((a) => a.named > 0)

// 26.12.2026: the first step the screen gives before it asks for an email. One real question of this check where some
// business was named and this one was not, with whom the assistant named and which sites it quoted there. `engine` is
// set when another assistant did name the site for the same question, so the line never says "AI" for one of the two.
// The report email repeats the same question as its step 1 (app/api/geo/notify/route.ts).
export function firstStep(rows: ResultRow[], domain: string) {
  const host = (d: string) => d.toLowerCase().replace(/^www\./, "")
  const own = host(domain)
  const missed = (a: EngineAnswer) => a.samples > 0 && !(a.named > 0) && a.named_instead.length > 0
  const row = rows.find((r) => !anyNamed(r) && Object.values(r.engines).some(missed)) ?? rows.find((r) => Object.values(r.engines).some(missed))
  if (!row) return null
  const hits = Object.entries(row.engines).filter(([, a]) => missed(a))
  const engine = anyNamed(row) || hits.length === 1 ? hits[0][0] : null
  const used = engine ? hits.slice(0, 1) : hits
  const rank = (lists: string[][]) => {
    const n = new Map<string, number>()
    for (const l of lists) for (const x of new Set(l)) n.set(x, (n.get(x) ?? 0) + 1)
    return n
  }
  const everywhere = rank(rows.flatMap((r) => Object.values(r.engines).map((a) => (a.sources ?? []).map(host))))
  const here = rank(used.map(([, a]) => (a.sources ?? []).map(host)))
  // Sites a business can compete with on the page: not its own, not a search engine, not an official body.
  const skip = (d: string) => !d || d === own || d.endsWith("." + own) || /(^|\.)google\.[a-z.]+$/.test(d) || /(^|\.)bing\.com$/.test(d) || /(^|\.)gov(\.[a-z]{2})?$|\.gov\.[a-z]{2}$/.test(d)
  const sites = [...here.entries()].filter(([d]) => !skip(d)).sort((x, y) => y[1] - x[1] || (everywhere.get(y[0]) ?? 0) - (everywhere.get(x[0]) ?? 0)).slice(0, 2).map(([d]) => d)
  const rivals = [...rank(used.map(([, a]) => a.named_instead)).entries()].sort((x, y) => y[1] - x[1]).slice(0, 2).map(([n]) => n)
  return { q: row.q, engine, sites, rivals }
}
