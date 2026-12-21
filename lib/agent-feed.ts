import { LADDER, LADDER_PAY, LADDER_USD, SAMPLE_PATH } from "@/lib/geo-pricing"
import { BASE, aiLink } from "@/lib/agent-tools"

// The services feed (ALG step 06, Kiryl 27 Nov 2026): what ItGrows sells, machine-readable, with the prices on the
// site. Field names follow the OpenAI commerce product feed (developers.openai.com/commerce/specs/feed, read
// 27 Nov 2026): item_id, title, description, url, brand, seller_name, image_url, availability, price ("499.00 USD").
// That schema has no field for a monthly plan or a setup fee, so the price is the first payment's recurring part
// and the rest is said in the description and in our own fields (billing_*). Checkout through an agent is off
// (is_eligible_checkout false) until a platform accepts us: applying is Kiryl's call (vos owner-add).
// The detailed report is free since 27 Oct 2026 (app/api/geo/research-checkout), so its price is 0.

const money = (cents: number) => `${(cents / 100).toFixed(2)} USD`

export function serviceFeed() {
  const common = {
    brand: "ItGrows",
    seller_name: "ItGrows",
    seller_url: BASE,
    seller_privacy_policy: `${BASE}/privacy`,
    seller_tos: `${BASE}/terms`,
    image_url: `${BASE}/og-image.png`,
    availability: "in_stock",
    is_digital: true,
    is_eligible_search: true,
    is_eligible_checkout: false,
    target_countries: ["US"],
    product_category: "Business & Industrial > Advertising & Marketing",
  }
  // The ladder since 21 Dec 2026 (VOS 204/205, lib/geo-pricing.ts LADDER).
  return [
    {
      ...common,
      item_id: "itgrows-ai-visibility-audit",
      title: "ItGrows AI Visibility Audit: who ChatGPT, Claude, Gemini and Perplexity name instead of you",
      description: `240 answers (20 of your customers' questions x 4 AI assistants x 3 asks), who is named instead of you and why, a 90-day plan and a 30-minute review with the founder. ${LADDER_USD.audit} once, paid upfront; credited to the 90-Day Sprint if you start it within ${LADDER.audit.creditDays} days.`,
      url: aiLink("/pricing", "other", "feed"),
      price: money(LADDER.audit.cents),
      billing_interval: "once",
      pay_url: aiLink(LADDER_PAY.audit, "other", "feed"),
    },
    {
      ...common,
      item_id: "itgrows-90-day-sprint",
      title: "ItGrows 90-Day Sprint: get recommended by ChatGPT, Claude, Gemini and Perplexity",
      description: `Done-for-you AI visibility in 90 days: setup and fixes on your site, up to ${LADDER.sprint.articlesPerMonth} articles a month on your domain, your profiles on the sites AI quotes, measurements on day 0, 45 and 90, and a report. ${LADDER_USD.sprint}: ${LADDER_USD.sprintHalf} at the start, ${LADDER_USD.sprintHalf} on day ${LADDER.sprint.secondPaymentDay}. Deadlines in the contract and a 90-day result guarantee. Support after it: ${LADDER_USD.support} a month, ${LADDER.support.minMonths} months minimum.`,
      url: aiLink("/pricing", "other", "feed"),
      price: money(LADDER.sprint.cents),
      billing_interval: "once",
      billing_alternative: `two payments of ${money(LADDER.sprint.installmentCents)}`,
      pay_url: aiLink(LADDER_PAY.sprint, "other", "feed"),
    },
    {
      ...common,
      item_id: "itgrows-ai-visibility-report",
      title: "ItGrows detailed AI visibility report (with an account)",
      description:
        "20 questions your buyers ask, each put to ChatGPT, Claude, Gemini and Perplexity: whether your business is named, who is named instead, and which sites the assistants cite. The 90-day plan comes with the audit. Included with an account, one site per account.",
      url: aiLink(SAMPLE_PATH, "other", "feed"),
      price: money(0),
      billing_interval: "once",
      pay_url: aiLink("/signup", "other", "feed"),
    },
  ]
}
