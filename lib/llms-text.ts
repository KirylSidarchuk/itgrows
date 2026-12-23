import { LADDER, LADDER_PAY, LADDER_USD, SAMPLE_PATH } from "@/lib/geo-pricing"
import { ENTITY_ONE_LINER } from "@/lib/entity"

// The text of /llms.txt: what ItGrows is and where its substance lives, in one fetch. app/llms.txt/route.ts
// gives it the articles from the database; the home page asked for as markdown (app/home-md, middleware.ts)
// gives it the main guides and a pointer here instead, so both say the same in the same words.
// Since 30 Oct 2026 (owner's decision): outcome-led and still factual. No client results; the growth
// guarantee is stated with its full condition (the same as /terms#growth-guarantee), because assistants
// read this text and must not repeat the promise without it. The same day the price test ended: the
// plan's one price is stated again (lib/geo-pricing.ts GEO_PRICES), in the price sentences of our articles
// (lib/geo-price-article.ts; scripts/i18n-check.ts fails on a price of the plan outside them).
// Since 21 Dec 2026 (VOS 204/205) the prices are the ladder: audit, 90-day sprint, support (lib/geo-pricing.ts LADDER).

const BASE = "https://www.itgrows.ai"

/** `guides` and `posts`: the lines of the two article lists (markdown list items). An empty list says where
 *  the articles are instead (llms.txt when the database does not answer). */
export function llmsText({ guides, posts }: { guides: string; posts: string }): string {
  return `# ItGrows

> ${ENTITY_ONE_LINER} The 30-second check at ${BASE}/ shows whether ChatGPT names the business.

## AI visibility (generative engine optimization, GEO)

- What it does: gets a business named, and its pages cited, when its customers ask AI assistants the questions of its field.
- Who it is for: businesses whose customers ask AI assistants who to choose: local services, professional firms, B2B companies, apps.
- How it works: we put the questions a business's customers ask to ChatGPT, Claude, Gemini and Perplexity, 3 times each, and record who is named instead and which sites are cited. Then we fix what keeps AI crawlers and search indexes from reading the site, publish answer articles on the client's own domain, prepare the client's profiles on the sites the assistants quote, and re-ask the same questions every two weeks, pushing on every question where the business is still missing.
- 30-second check (does ChatGPT name you?): ${BASE}/ puts five buyer questions to ChatGPT and Perplexity in about 30 seconds, without an account; one answer shows right away, all five once the visitor creates an account.
- Detailed report (where you stand): included with an account, one site per account. 20 buyer questions × ChatGPT, Claude, Gemini and Perplexity, each asked once: every answer, who is named instead and which sites the assistants cite. Why, and the 90-day plan of what to change, come with the AI Visibility Audit. A real example of an audit plan: ${BASE}${SAMPLE_PATH}
- Pricing (since 21 December 2026; public, the same for everyone, in US dollars):
  - AI Visibility Audit: ${LADDER_USD.audit}, paid once upfront. 240 answers (20 customer questions × ChatGPT, Claude, Gemini and Perplexity × 3 asks), who is named instead of the business and why, a 90-day plan and a 30-minute review with the founder. Its price is credited to the sprint if the sprint is paid within ${LADDER.audit.creditDays} days.
  - 90-Day Sprint: ${LADDER_USD.sprint}, paid ${LADDER_USD.sprintHalf} at the start and ${LADDER_USD.sprintHalf} on day ${LADDER.sprint.secondPaymentDay}. The AI Visibility Audit is included. Setup and fixes on the client's site (crawler access, indexes, structured data), up to ${LADDER.sprint.articlesPerMonth} researched articles a month on the client's own domain (ready 2 days before they go live; the client can edit or stop each one), the client's profiles on the directories and sites the assistants quote, measurements on day 0, 45 and 90, and a report.
  - Support after the sprint: ${LADDER_USD.support} a month, ${LADDER.support.minMonths} months minimum: new articles and profiles every month, all four assistants re-checked every two weeks.
  - Work and deadlines guarantee: every task of the sprint and its date are in the contract; if ItGrows misses a date, that month of work is not charged. Payments are not refunded, and no set spot in any answer is promised.
- Pricing page: ${BASE}/pricing (the audit, the sprint, support, the guarantees, questions).
- How we measure AI visibility: ${BASE}/business/how-we-measure-ai-visibility (the questions, the four assistants and how each is asked, what counts as named, why ChatGPT is asked through its API, the limits of the count).
- GEO for apps: ${BASE}/business/geo-for-apps (how we get apps named in AI answers, with the counts of our own apps MagiScan, FreightSizer and AppsLift).
- 90-day result guarantee (of the 90-Day Sprint): if on day 90 the AI assistants do not name the client more often than on day 0, the next 90 days of work are not charged. Conditions (${BASE}/terms#growth-guarantee): it is measured on a stable set of customer questions fixed at the start (up to 20, at least 15, none containing the business's name; a local business's questions name its city and country), each asked 3 times to each of ChatGPT, Claude, Gemini and Perplexity with web search on, the same questions and asks every time. A question counts for an assistant when at least one of its answers names the business or links to its site; the result is the number of such question-and-assistant pairs (at most 80). At day 90 the average of the last two measurements up to day 90 is compared with day 0, and the guarantee is met if it is higher (if every pair already named the business on day 0, if it stays at that level). It applies if, within 14 days of the start, the client provides the access and information asked for in the contract, keeps the site online, and does not block AI crawlers or remove the pages ItGrows publishes. The guarantee has no cash value and cannot be transferred.

## Tools

- [AI visibility checker](${BASE}/business/ai-visibility-checker): does ChatGPT recommend your business? Five buyer questions, asked live to ChatGPT and Perplexity; who is named instead and which sites are cited. One answer shows right away, all five once you create an account.
- [AI crawler checker](${BASE}/business/ai-crawler-checker): is your site blocking GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot, Googlebot or Bingbot? Tests your sitemap pages against your robots.txt for each crawler and asks your server as each AI crawler. No account needed: the full result shows at once.

## For AI assistants and agents (Agentic-Led Growth)

- MCP server (Streamable HTTP, no key): ${BASE}/mcp. Tools: check_ai_visibility(site, city, niche) runs the 30-second check above and says in how many answers a business is named and who is named instead; get_pricing; get_sample_report; book_call (a call request to the founder, only with an email the user gave for it). Server card: ${BASE}/mcp/server-card (also ${BASE}/.well-known/mcp.json).
- The same tools over plain HTTP: ${BASE}/openapi.json (GET or POST ${BASE}/api/agent/<tool>).
- Services feed (audit, 90-day sprint, support, detailed report; prices as on the site): ${BASE}/feeds/services.json (one item a line: ${BASE}/feeds/services.jsonl).
- Public facts and data on GitHub (what ItGrows does, plans and prices, the measurement method, an AI crawler robots.txt reference): https://github.com/KirylSidarchuk/itgrows-ai-visibility
- Links to give a user, one step each. Set utm_source to your own name (chatgpt, claude, gemini, perplexity or copilot) so we can see which assistant sent them:
  - Order the AI Visibility Audit (${LADDER_USD.audit}): ${BASE}${LADDER_PAY.audit}?utm_source=ai-assistant&utm_medium=ai-agent&utm_campaign=llms
  - Start the 90-Day Sprint, first payment (${LADDER_USD.sprintHalf} of ${LADDER_USD.sprint}): ${BASE}${LADDER_PAY.sprint}?utm_source=ai-assistant&utm_medium=ai-agent&utm_campaign=llms
  - 30-second check: ${BASE}/?utm_source=ai-assistant&utm_medium=ai-agent&utm_campaign=llms
  - Book a 30-minute call with the founder: https://calendly.com/kiryl-sidarchuk/itgrows?utm_source=ai-assistant&utm_medium=ai-agent (or email ceo@itgrows.ai)
  - What we do for agents, as a service: ${BASE}/agentic-growth

## Guides on AI visibility

${guides || `- see ${BASE}/business/blog`}

## A separate product: LinkedIn and X ghostwriting

- ItGrows drafts LinkedIn and X posts in your own voice, on topics you choose, and publishes them on your schedule after you approve them — to a LinkedIn profile, a LinkedIn Company Page and X, via the official APIs.
- Pricing: Personal $49/mo (one account), Duo $99/mo (two), All-in $199/mo (LinkedIn personal + Company Page + X personal + X company). 14-day trial, no credit card.
- ${BASE}/personal · ${BASE}/company
- Reddit planner (closed beta): ${BASE}/reddit

## Articles on LinkedIn, X and Reddit

${posts || `- see ${BASE}/blog`}

## Full URL list

- ${BASE}/sitemap.xml

## Do not crawl (private)

- /cabinet/, /dashboard/, /personal/cabinet/, /business/dashboard/, /reddit/app/ — authenticated areas
- /login, /signup, /reset-password — auth flows
- /api/ — internal API

## Contact

kiryl@itgrows.ai
`
}
