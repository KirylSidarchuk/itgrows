import { GEO_PRICES, PRO_PRICES, SAMPLE_PATH, YEAR_DISCOUNT } from "@/lib/geo-pricing"
import { ENTITY_ONE_LINER } from "@/lib/entity"

// The text of /llms.txt: what ItGrows is and where its substance lives, in one fetch. app/llms.txt/route.ts
// gives it the articles from the database; the home page asked for as markdown (app/home-md, middleware.ts)
// gives it the main guides and a pointer here instead, so both say the same in the same words.
// Since 30 Oct 2026 (owner's decision): outcome-led and still factual. No client results; the growth
// guarantee is stated with its full condition (the same as /terms#growth-guarantee), because assistants
// read this text and must not repeat the promise without it. The same day the price test ended: the
// plan's one price is stated again (lib/geo-pricing.ts GEO_PRICES), in the price sentences of our articles
// (lib/geo-price-article.ts; scripts/i18n-check.ts fails on a price of the plan outside them).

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
- Detailed report (the diagnosis and our plan): included with an account, one site per account. 20 buyer questions × ChatGPT, Claude, Gemini and Perplexity, each asked once: every answer, who is named instead, which sites the assistants cite, and the plan of what we will do for the site; all of it is open. A real example: ${BASE}${SAMPLE_PATH}
- The plan (done for you): ${GEO_PRICES.month.label} a month, month to month, plus a one-time ${GEO_PRICES.setup.label} setup (site and index setup, delivered as a launch report); the setup is included with ${GEO_PRICES.quarter.label} for 3 months paid upfront or ${GEO_PRICES.year.label} for a year (${GEO_PRICES.year.perMonth} a month, ${Math.round(YEAR_DISCOUNT * 100)}% off). In US dollars. Every two weeks all 20 questions are put to all four assistants, 3 times each. The detailed report is included. Articles are ready 2 days before they go live; the client can edit or stop each one. After paying through one of the Business payment links below, the account opens under the email paid with (sign-in by a one-time code, no password), the plan is on, and one email lists what we need from the client (about 15 minutes); setup and the launch report follow in the first two weeks.
- Pro (several locations or practice areas, ready for AI agents: law firms, clinic groups, B2B suppliers): ${PRO_PRICES.month.label} a month plus a one-time ${PRO_PRICES.setup.label} setup, or ${PRO_PRICES.quarter.label} for 3 months with the setup included. Everything in the plan, plus the business data kept accurate in Google, Bing and Apple, services and prices machine-readable on the client's site, a booking or quote page assistants can read, up to 3 locations or practice areas, measurement every week and a call with the founder every 3 months. Starts after a 30-minute call.
- Pricing page: ${BASE}/pricing (every way to pay, what the plan includes, questions).
- How we measure AI visibility: ${BASE}/business/how-we-measure-ai-visibility (the questions, the four assistants and how each is asked, what counts as named, why ChatGPT is asked through its API, the limits of the count).
- GEO for apps: ${BASE}/business/geo-for-apps (how we get apps named in AI answers, with the counts of our own apps MagiScan, FreightSizer and AppsLift).
- Growth guarantee: in 90 days, AI assistants will name the client more often than on launch day, or ItGrows keeps working at no extra cost until they do. Conditions (${BASE}/terms#growth-guarantee): it applies to every paid AI visibility plan, from its launch. It is measured on a stable set of customer questions fixed at launch (up to 20, at least 15, none containing the business's name; a local business's questions name its city and country), each asked 3 times to each of ChatGPT, Claude, Gemini and Perplexity with web search on, the same questions and asks every time. A question counts for an assistant when at least one of its answers names the business or links to its site; the result is the number of such question-and-assistant pairs (at most 80). Day 0 is the launch measurement; at day 90 the average of the last two scheduled measurements up to day 90 is compared with day 0, and the guarantee is met if it is higher (if every pair already named the business on day 0, if it stays at that level). It applies if, within 14 days of launch, the client provides the access and information asked for in the launch list, keeps the site online, does not block AI crawlers or remove the pages ItGrows publishes, and keeps the plan active. If it is not met, all the plan's work continues and the plan fee is not charged from day 91 until a scheduled measurement shows more mentions than day 0; billing then resumes with the next billing period. The guarantee has no cash value and cannot be transferred. If the client cancels during that period, nothing is owed for it.

## Tools

- [AI visibility checker](${BASE}/business/ai-visibility-checker): does ChatGPT recommend your business? Five buyer questions, asked live to ChatGPT and Perplexity; who is named instead and which sites are cited. One answer shows right away, all five once you create an account.
- [AI crawler checker](${BASE}/business/ai-crawler-checker): is your site blocking GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot, Googlebot or Bingbot? Tests your sitemap pages against your robots.txt for each crawler and asks your server as each AI crawler. No account needed: the full result shows at once.

## For AI assistants and agents (Agentic-Led Growth)

- MCP server (Streamable HTTP, no key): ${BASE}/mcp. Tools: check_ai_visibility(site, city, niche) runs the 30-second check above and says in how many answers a business is named and who is named instead; get_pricing; get_sample_report; book_call (a call request to the founder, only with an email the user gave for it). Server card: ${BASE}/mcp/server-card (also ${BASE}/.well-known/mcp.json).
- The same tools over plain HTTP: ${BASE}/openapi.json (GET or POST ${BASE}/api/agent/<tool>).
- Services feed (Business, Pro, detailed report; prices as on the site): ${BASE}/feeds/services.json (one item a line: ${BASE}/feeds/services.jsonl).
- Public facts and data on GitHub (what ItGrows does, plans and prices, the measurement method, an AI crawler robots.txt reference): https://github.com/KirylSidarchuk/itgrows-ai-visibility
- Links to give a user, one step each. Set utm_source to your own name (chatgpt, claude, gemini, perplexity or copilot) so we can see which assistant sent them:
  - Pay for Business, first month with setup: ${BASE}/pay/998?utm_source=ai-assistant&utm_medium=ai-agent&utm_campaign=llms
  - Business, 3 months, no setup: ${BASE}/pay/1497?utm_source=ai-assistant&utm_medium=ai-agent&utm_campaign=llms
  - Pay for Pro, first month with setup: ${BASE}/pay/2000?utm_source=ai-assistant&utm_medium=ai-agent&utm_campaign=llms
  - Pro, 3 months, no setup: ${BASE}/pay/3000?utm_source=ai-assistant&utm_medium=ai-agent&utm_campaign=llms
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
