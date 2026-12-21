import { LADDER, ladderLabels, type GeoPrices } from "@/lib/geo-pricing"

// Our articles carry ItGrows' price in their text, in the wording of the writer's facts (VM /root/blog_engine
// own_geo_facts.json), in English and in German. Until 21 Dec 2026 that was the plan's price ($499 a month plus a
// one-time $499 setup, $1,497 for 3 months, $4,788 for a year); since then ItGrows sells the ladder (VOS 204/205,
// lib/geo-pricing.ts LADDER). The stored text stays as it was written: every page that shows an article (the
// article pages, their markdown copies) swaps exactly our own old price clause for the ladder's as it renders. A
// sentence in other words stays untouched, and so does any other company's price, however close: each rule needs a
// phrase only our own old prices make ("$499 a month plus a one-time $499 setup").
// Before 21 Dec 2026 this file swapped the same phrases for the visitor's price of the price test (git tag
// prices-499-pro1000-before-ladder-2112).

const NB = "[ \\u00a0]"

function enClause(): string {
  const l = ladderLabels("en")
  return `${l.audit} for the AI Visibility Audit, then ${l.sprint} for the ${LADDER.sprint.days}-Day Sprint (two payments) and ${l.support} a month for support after it`
}
function deClause(): string {
  const l = ladderLabels("de")
  return `${l.audit} für das Audit der KI-Sichtbarkeit, danach ${l.sprint} für den 90-Tage-Sprint (zwei Zahlungen) und ${l.support} pro Monat für die Betreuung danach`
}

const EN_RULES: [RegExp, () => string][] = [
  // The comparison tables label our old plan "Business:"; the ladder has no Business plan.
  [/\bBusiness: (?=\$499 a month)/g, () => "ItGrows: "],
  [
    /\$499 a month(?:, month to month,)? (?:plus|\+) (?:a one-time )?\$499 setup(?:[;,]? (?:(?:the setup|it) is (?:free|included)|(?:setup )?free) (?:with|when you pay) \$1,497 for 3 months(?: paid)?(?: upfront)? or \$4,788 (?:for )?a year(?: \(\$399 a month(?:, 20% off)?\))?)?/g,
    enClause,
  ],
  [/\$499 plus a one-time \$499 setup/g, enClause],
  // The comparison articles (itgrows-vs-*, geo-tools-compared) also described the old Business and Pro plans around
  // the price. Each rule below is our own old wording, word for word; it is dropped or said the ladder's way.
  [/\. Pro: \$1,000 a month plus a one-time \$1,000 setup, or \$3,000 for 3 months with the setup free/g, () => ""],
  [/, or Pro at \$1,000 a month plus a one-time \$1,000 setup/g, () => ""],
  [/every two weeks on Business,? (?:and )?every week on Pro/g, () => "on day 0, 45 and 90 of the sprint, then every two weeks on support"],
  [/The Business plan covers one site\. /g, () => ""],
  [
    /Pro, for several locations or practice areas, adds up to 3 locations or practice areas, [^.<]*?a call with the founder every 3 months\./g,
    () =>
      `The ${LADDER.sprint.days}-Day Sprint covers setup and fixes on your site, up to ${LADDER.sprint.articlesPerMonth} researched articles a month on your domain, your profiles on the sites AI quotes, and measurements on day 0, 45 and 90; every task and its date are in the contract.`,
  ],
  [/a public price, month to month, instead of a custom package/g, () => "a public price and a fixed 90-day scope instead of a custom package"],
  [/(?:<li>\s*|- )?you have several locations or practice areas and want weekly checks and a business ready for AI agents, which is our Pro plan;(?:\s*<\/li>|\n)?/g, () => ""],
  [/; Pro for firms with several locations or practice areas\./g, () => "."],
  [/ItGrows, our own product, is a \$499-a-month service that/g, () => {
    const l = ladderLabels("en")
    return `ItGrows, our own product, is a done-for-you service (a ${l.audit} audit, then a ${l.sprint} ${LADDER.sprint.days}-Day Sprint) that`
  }],
]

const DE_RULES: [RegExp, () => string][] = [
  [
    new RegExp(
      `499${NB}\\$ pro Monat plus (?:einmalig )?499${NB}\\$ (?:für die )?Einrichtung(?:; (?:sie|die Einrichtung) entfällt bei 1\\.497${NB}\\$ für 3 Monate(?: im Voraus)? oder 4\\.788${NB}\\$ für ein Jahr(?: \\(399${NB}\\$ pro Monat(?:, 20${NB}% Rabatt)?\\))?)?`,
      "g",
    ),
    deClause,
  ],
  [/Der Plan ist monatlich kündbar und kostet /g, () => "ItGrows kostet "],
]

/** The article's text (HTML, markdown or a meta description) with our own old price clauses as the ladder.
 *  `prices` is no longer used (the ladder is the same for everyone); it stays so the callers need no change. */
export function priceArticleText(text: string, prices?: GeoPrices): string {
  void prices
  let out = text
  for (const [re, make] of [...EN_RULES, ...DE_RULES]) out = out.replace(re, () => make())
  // "growth guarantee" was the old plan's name for it; the sprint's guarantee is about the result on day 90.
  out = out.replace(/\b(written|with a|our) growth guarantee/g, "$1 result guarantee")
  return out
}
