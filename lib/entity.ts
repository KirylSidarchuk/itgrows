// One description of ItGrows, used everywhere a page, a schema or a listing says what we are, so
// search engines and assistants read the same thing on every page.
//
// Owner's decision, 26 Oct 2026: wherever machines read who we are (this Organization, knowsAbout,
// /about, llms.txt, directory texts) ItGrows is described as AI visibility (GEO) only. The LinkedIn/X
// product is a separate product with its own pages (/personal) and its own line in the navigation
// and the footer; it is not part of this description. Assistants were answering "a LinkedIn tool".

// Since 30 Oct 2026 (owner's decision) ENTITY_ABOUT[1] states the growth guarantee's line and the link
// to its conditions (/terms#growth-guarantee), without the qualifier ('until they do' is only in the
// footnote, llms.txt and the Terms): it renders only on /about, as plain text. No other guarantee,
// number or client result belongs here.

export const ENTITY_ONE_LINER =
  "ItGrows is an AI visibility (generative engine optimization, GEO) service that gets businesses named when their customers ask ChatGPT, Claude, Gemini and Perplexity: it publishes answer pages on the company's own website, makes the site readable for AI crawlers and search indexes, and re-asks the customers' questions to all four assistants every two weeks."

export const ENTITY_ABOUT = [
  "ItGrows gets a company named when its customers ask an AI assistant. We put the questions those customers ask to ChatGPT, Claude, Gemini and Perplexity, 3 times each, and see who is named in its place and which sites are cited. Then we do the work: we open the site to AI crawlers and search indexes, publish pages on the company's own domain that answer those questions, and prepare its profiles on the sites the assistants quote. Every two weeks we ask again and push wherever the company is still missing.",
  "Every paid plan carries a growth guarantee: in 90 days, AI assistants will name you more often than on the day we start; if not, we keep working and you pay nothing until they do (conditions: itgrows.ai/terms#growth-guarantee).",
]

// Share images. The GEO one is drawn by app/og/geo; og-image.png shows the LinkedIn/X product.
export const OG_GEO = { url: "https://www.itgrows.ai/og/geo", width: 1200, height: 630 }
export const OG_PERSONAL = { url: "https://www.itgrows.ai/og-image.png", width: 1200, height: 630 }

// sameAs: the profiles that are ours and open. 26 Nov 2026: our LinkedIn company page,
// linkedin.com/company/itgrowsai (Kiryl is its admin, checked 24 Nov 2026). NOT linkedin.com/company/itgrows:
// that is another company (IT grows DOO, Novi Sad), and its address must never be ours anywhere. On 26 Oct 2026
// there was no other profile (OMR Reviews, Clutch, Product Hunt, SaaSHub: 404; Wikidata: no item); add each one
// here once it exists and opens. No postal address here: ItGrows is run by Magiscan Inc. (components/CompanyLine.tsx).
// 30 Nov 2026: our G2 profile (seller ItGrows, SEO Services), found live on g2.com search.
// 17 Dec 2026: our public facts repository on GitHub (decision VOS No 167, test until 14 Jan 2027).
// 10 Dec 2026: our Clutch profile, "Profile status: Published" in the vendor dashboard, opens without signing in.
export const ORGANIZATION_SAME_AS = [
  "https://www.linkedin.com/company/itgrowsai/",
  "https://www.g2.com/products/itgrows/reviews",
  "https://clutch.co/profile/itgrows",
  "https://github.com/KirylSidarchuk/itgrows-ai-visibility",
] as const

export const ORGANIZATION = {
  "@type": "Organization",
  "@id": "https://www.itgrows.ai/#organization",
  name: "ItGrows",
  alternateName: "ItGrows.ai",
  url: "https://www.itgrows.ai",
  logo: "https://www.itgrows.ai/logo.jpg",
  email: "kiryl@itgrows.ai",
  description: ENTITY_ONE_LINER,
  sameAs: [...ORGANIZATION_SAME_AS],
  // 09.12.2026, Kiryl: the founder is named and linked to his own site, kiryls.com (same @id as there).
  founder: { "@type": "Person", "@id": "https://kiryls.com/#kiryl", name: "Kiryl Sidarchuk", url: "https://kiryls.com/" },
  knowsAbout: [
    "Generative engine optimization",
    "AI visibility",
    "Answer engine optimization",
    "AI search optimization",
    "ChatGPT search",
    "Perplexity",
    "Claude",
    "Google Gemini",
    "AI crawlers",
  ],
}
