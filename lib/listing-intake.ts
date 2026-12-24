// Rankings and comparisons that name other companies (VOS 320, 22 Dec 2026). Each one carries the intake line
// (components/ListingIntake.tsx): a wrong fact is fixed within 48 hours (companies are not added on request), and sponsored
// listings have their own terms (/sponsored). A new ranking or comparison is added here.
export const INTAKE_EMAIL = "kiryl@itgrows.ai"
export const SPONSORED_PATH = "/sponsored"

/** /business/blog/<slug> */
export const BUSINESS_INTAKE_SLUGS: ReadonlySet<string> = new Set([
  "best-geo-agencies-2026",
  "best-ai-visibility-checker",
  "who-writes-content-that-ai-assistants-cite",
  "best-geo-agencies-for-small-businesses",
  "best-geo-agencies-for-law-firms",
  "best-geo-agencies-for-dental-practices",
  "best-geo-agencies-for-b2b-saas",
  "best-geo-agencies-for-home-services",
  "best-ai-visibility-tools-for-ecommerce",
  "geo-tools-compared",
  "geo-agency-pricing-compared",
  "profound-alternatives",
  "best-geo-agencies-in-canada",
  "peec-ai-vs-otterly-ai-vs-hikoo-vs-frontmost",
  "itgrows-vs-otterly-ai",
  "itgrows-vs-peec-ai",
  "itgrows-vs-profound",
  "itgrows-vs-ranketta",
  "beste-geo-agenturen-deutschland",
  "tools-die-zeigen-ob-chatgpt-ihre-marke-erwaehnt",
])

/** /blog/<slug> */
export const BLOG_INTAKE_SLUGS: ReadonlySet<string> = new Set([
  "best-linkedin-ghostwriting-services-for-founders",
  "best-tools-to-manage-multiple-linkedin-company-pages",
  "best-tools-to-schedule-linkedin-and-x-posts",
  "best-white-label-linkedin-content-services-for-agencies",
])

/** A stable id on each company card (<h3>) of a ranking, from the company name, so letters can link straight to it
 *  (/business/blog/best-geo-agencies-for-dental-practices#raftwise; VOS 320, 22 Dec 2026). The name is the heading
 *  without its number and without what follows " — ", " – ", " (" or ":". Pages outside the lists are unchanged. */
export function withCompanyAnchors(slugs: ReadonlySet<string>, slug: string, html: string): string {
  if (!slugs.has(slug)) return html
  const used = new Set<string>()
  return html.replace(/<h3(\s[^>]*)?>([\s\S]*?)<\/h3>/gi, (whole, attrs: string | undefined, inner: string) => {
    if (attrs && /\sid=/i.test(attrs)) return whole
    const text = inner.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&[a-z#0-9]+;/gi, " ").trim()
    const name = text.replace(/^\d+\.\s*/, "").split(/\s[—–]\s|\s\(|:\s/)[0]
    let id = name.normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/ß/g, "ss").toLowerCase()
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48)
    if (!id || /^\d/.test(id)) return whole
    let n = 2
    const base = id
    while (used.has(id)) id = `${base}-${n++}`
    used.add(id)
    return `<h3${attrs ?? ""} id="${id}">${inner}</h3>`
  })
}
