import { auth } from "@/auth"
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server"
import { localeMiddleware } from "@/lib/i18n/middleware"
import { LOCALE_HEADER } from "@/lib/i18n/config"
import { GERMAN_GUIDE_SLUGS, GUIDE_HEADER } from "@/lib/geo-guides"
import { decidePrice, isPricedPath, priceCookieOptions, priceRequestHeaders } from "@/lib/geo-price-visitor"
import { MD_NEGOTIATED_HEADER, wantsMarkdown } from "@/lib/md-negotiation"

// Two jobs, kept apart so the public pages never wait on a session lookup:
// 1. The cabinets (/dashboard, /business/dashboard, /cabinet) require a login, exactly as before.
// 2. The public AI-visibility pages get their language (lib/i18n/middleware.ts): /de, /fr, /es and
//    /ru are rewritten to the same page in that language, /en/… goes to the unprefixed English
//    address, and a first visit is sent once to the visitor's own language.
// 3. The German guides (/business/blog/<German slug>) are marked German, nothing else changes.
// 4. The plan's price test: the price a public GEO page shows is decided here, before it renders, and
//    reaches it in request headers (lib/geo-price-visitor.ts). The cabinets and the LinkedIn/X product
//    are not part of it.
// 5. The articles (/blog/<slug>, /business/blog/<slug>) and the home page ("/") answer "Accept: text/markdown"
//    in markdown (lib/md-negotiation.ts): an article with its markdown copy, the home page with the text of
//    llms.txt (app/home-md). The articles and the home page name their machine-readable versions in a Link
//    header: the markdown copy, the sitemap, llms.txt (13 Nov 2026).

const CABINETS = ["/dashboard", "/business/dashboard", "/cabinet"]

const requireLogin = auth((req) => {
  const { nextUrl, auth: session } = req
  const isLoggedIn = !!session?.user

  const isDashboard = nextUrl.pathname.startsWith("/dashboard")
  const isBusinessDashboard = nextUrl.pathname.startsWith("/business/dashboard")
  const isCabinet = nextUrl.pathname.startsWith("/cabinet")

  if ((isDashboard || isBusinessDashboard || isCabinet) && !isLoggedIn) {
    // A sales link into the GEO cabinet keeps its mark: the sign-in page pins the one price (lib/geo-price-visitor.ts).
    const sales = isBusinessDashboard && nextUrl.searchParams.get("ref") === "li" ? "&ref=li" : ""
    return NextResponse.redirect(new URL(`/login?callbackUrl=${encodeURIComponent(nextUrl.pathname)}${sales}`, nextUrl))
  }

  return NextResponse.next()
})

// The German guides are the #de section of the one guides list (app/business/blog/page.tsx), not a
// page of their own. /de/business/blog goes there for good (308, with the anchor), instead of the
// temporary 307 to the top of the English list that lib/i18n/middleware.ts gives every other
// prefixed address outside the GEO pages. /de/business/blog/<slug> is unchanged: 307 to the article.
const DE_GUIDES = /^\/de\/business\/blog\/?$/

// A guide in German gets the language header "de" and Content-Language: de. Every other guide is
// English: a client-sent language header is dropped, as lib/i18n/middleware.ts does. No cookie and
// no redirect: reading a German article does not choose the visitor's language for the GEO pages.
// Every guide is named in GUIDE_HEADER, so app/layout.tsx takes <html lang> from the article itself
// (blog_posts.lang), right from a German guide's first request.
// "<slug>.md" (the markdown alternate, a rewrite in next.config.ts) is left alone.
const GUIDE = /^\/business\/blog\/([a-z0-9-]+)\/?$/

// German guides from the database (site audit 10 Dec 2026: a German guide published after the hand-kept list
// GERMAN_GUIDE_SLUGS went out without Content-Language). No database here: the list comes from
// app/api/blog/german-guides (cached at the CDN), is kept for 5 minutes and refreshed in the background, so no
// request waits for it. Until it arrives, or if the route fails, GERMAN_GUIDE_SLUGS alone decides.
const GERMAN_TTL_MS = 5 * 60 * 1000
let germanFromDb: ReadonlySet<string> = new Set()
let germanCheckedAt = 0
let germanLoading: Promise<void> | null = null

function refreshGermanGuides(origin: string): Promise<void> {
  germanLoading ??= fetch(`${origin}/api/blog/german-guides`, { headers: { accept: "application/json" } })
    .then(async (r) => {
      if (!r.ok) return
      const body = (await r.json()) as { de?: unknown }
      if (Array.isArray(body.de)) germanFromDb = new Set(body.de.filter((s): s is string => typeof s === "string"))
    })
    .catch(() => {})
    .finally(() => {
      germanCheckedAt = Date.now()
      germanLoading = null
    })
  return germanLoading
}

function isGermanGuide(slug: string): boolean {
  return GERMAN_GUIDE_SLUGS.has(slug) || germanFromDb.has(slug)
}

function guide(forwarded: Headers, slug: string): NextResponse {
  const headers = new Headers(forwarded)
  headers.set(GUIDE_HEADER, slug)
  if (!isGermanGuide(slug)) {
    headers.delete(LOCALE_HEADER)
    return NextResponse.next({ request: { headers } })
  }
  headers.set(LOCALE_HEADER, "de")
  const res = NextResponse.next({ request: { headers } })
  res.headers.set("Content-Language", "de")
  return res
}

// German-only pages outside the localized GEO pages (22 Nov 2026, Venture OS №72): the page for orthodontists and
// dental practices exists in German alone. Marked German like a German guide: the language header and
// Content-Language, no cookie, no redirect. /de/business/kieferorthopaedie is sent here by lib/i18n/middleware.ts
// (307 to the unprefixed address, as for every page that is not localized).
const GERMAN_PAGES = /^\/business\/(kieferorthopaedie|kieferorthopaedie\/beispielbericht|aesthetische-chirurgie|impressum|datenschutz|partner)\/?$/

function germanPage(forwarded: Headers): NextResponse {
  const headers = new Headers(forwarded)
  headers.set(LOCALE_HEADER, "de")
  const res = NextResponse.next({ request: { headers } })
  res.headers.set("Content-Language", "de")
  return res
}

// An article of the blog at /blog/<slug> shows a price too; "<slug>.md" is a rewrite, and stays as it is.
const BLOG_POST = /^\/blog\/[a-z0-9-]+\/?$/

function respond(req: NextRequest, forwarded: Headers): NextResponse {
  const { pathname } = req.nextUrl
  // Only guide() names a guide; a client-sent one is dropped everywhere.
  forwarded.delete(GUIDE_HEADER)
  if (pathname.startsWith("/business/blog/")) {
    const slug = GUIDE.exec(pathname)?.[1]
    return slug ? guide(forwarded, slug) : NextResponse.next()
  }
  if (GERMAN_PAGES.test(pathname)) return germanPage(forwarded)
  // An ad's landing page (/business is "/" at its own address, next.config.ts) and the blog's articles
  // have no language of their own.
  if (pathname === "/business" || BLOG_POST.test(pathname)) return NextResponse.next({ request: { headers: forwarded } })
  return localeMiddleware(req, forwarded)
}

const BASE = "https://www.itgrows.ai"

// An article at its own address. Its markdown copy ("<slug>.md") has a dot and does not match.
const ARTICLE = /^\/(business\/)?blog\/([a-z0-9-]+)\/?$/

// An agent that asked for markdown gets it at the address it asked: an article's markdown copy (its route,
// app/blog-md or app/business-blog-md), or for the home page the text of llms.txt (app/home-md). The route
// answers, told by MD_NEGOTIATED_HEADER to keep the answer out of shared caches. No price and no language
// here: an article's copy is the stored text, the same as at "<slug>.md"; the home page's text is English
// and names the one price, and an agent with a German browser's languages is not sent to /de.
function markdownAt(req: NextRequest, route: string): NextResponse {
  const url = req.nextUrl.clone()
  url.pathname = route
  const headers = new Headers(req.headers)
  headers.set(MD_NEGOTIATED_HEADER, "1")
  const res = NextResponse.rewrite(url, { request: { headers } })
  res.headers.set("Vary", "Accept")
  return res
}

// Where the machine-readable versions are, for agents that read response headers (RFC 8288). Every
// article of /blog and /business/blog has a markdown copy; a missing slug is a 404 page either way.
function linkHeader(pathname: string, article: RegExpExecArray | null): string | null {
  const sitemap = `<${BASE}/sitemap.xml>; rel="sitemap"`
  if (article) return `<${BASE}/${article[1] ? "business/" : ""}blog/${article[2]}.md>; rel="alternate"; type="text/markdown", ${sitemap}`
  if (pathname === "/") return `${sitemap}, <${BASE}/llms.txt>; rel="describedby"; type="text/markdown"`
  return null
}

export default async function middleware(req: NextRequest, event: NextFetchEvent) {
  const { pathname } = req.nextUrl
  if (CABINETS.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    return requireLogin(req, event as never)
  }
  if (DE_GUIDES.test(pathname)) {
    const url = req.nextUrl.clone()
    url.pathname = "/business/blog"
    url.hash = "de"
    const res = NextResponse.redirect(url, 308)
    res.headers.set("Cache-Control", "private, no-store")
    return res
  }
  if (pathname.startsWith("/business/blog/") && Date.now() - germanCheckedAt > GERMAN_TTL_MS) {
    event.waitUntil(refreshGermanGuides(req.nextUrl.origin))
  }
  const article = ARTICLE.exec(pathname)
  const markdown = wantsMarkdown(req.headers.get("accept"))
  if (article && markdown) return markdownAt(req, `/${article[1] ? "business-blog-md" : "blog-md"}/${article[2]}`)
  // The home page in markdown (Cloudflare's isitagentready asks "/" for it). GET and HEAD only: a POST stays
  // the page's. /de, /fr, /es and /ru stay pages: llms.txt has no text in those languages.
  if (pathname === "/" && markdown && (req.method === "GET" || req.method === "HEAD")) return markdownAt(req, "/home-md")
  // /terms shows no price and stays cached, but letters link it and it links "/": only a sales link is decided there.
  const termsSales = pathname === "/terms" && req.nextUrl.searchParams.get("ref") === "li"
  const price = isPricedPath(pathname) || termsSales ? await decidePrice(req) : null
  const res = respond(req, priceRequestHeaders(req, price))
  if (price) {
    const options = priceCookieOptions(req.nextUrl.protocol === "https:")
    for (const [name, value] of Object.entries(price.cookies)) res.cookies.set(name, value, options)
  }
  // An article's address and the home page answer by Accept now (above), so caches keep the page and the
  // markdown apart. Next's page renderer sets its own Vary on the page and drops this one under next start
  // (16.2.2); that stays safe: the page is "private, no-store", and so is the markdown answer, which keeps
  // its Vary.
  if (article || pathname === "/") res.headers.append("Vary", "Accept")
  const link = linkHeader(pathname, article)
  if (link && !res.headers.has("location")) res.headers.append("Link", link)
  return res
}

// Literal lists only (Next reads them at build time). The public GEO pages here must match
// PUBLIC_GEO_PATHS in lib/i18n/config.ts; scripts/i18n-check.ts fails if they drift apart.
export const config = {
  matcher: [
    // Cabinets: login required.
    "/dashboard/:path*",
    "/business/dashboard",
    "/business/dashboard/:path*",
    "/cabinet",
    "/cabinet/:path*",
    // Public GEO pages: language and the price test.
    "/",
    // An ad's landing page: "/" at its own address (next.config.ts), so the same price test.
    "/business",
    "/business/ai-visibility-checker",
    "/business/ai-crawler-checker",
    "/business/sample-report",
    // A German-only page: marked German (GERMAN_PAGES above).
    "/business/kieferorthopaedie",
    "/business/kieferorthopaedie/beispielbericht",
    "/business/aesthetische-chirurgie",
    "/business/impressum",
    "/business/datenschutz",
    "/business/partner",
    "/about",
    "/login",
    "/signup",
    "/(de|fr|es|ru)/:path*",
    // English has no prefix: /en/… is sent to the unprefixed address.
    "/en/:path*",
    // The guides: German ones are marked German (lib/geo-guides.ts), and all have a price.
    "/business/blog/:slug",
    // The blog's articles have a price too.
    "/blog/:slug",
    // No price, but a letter's link with ?ref=li pins the one price here.
    "/terms",
  ],
}
