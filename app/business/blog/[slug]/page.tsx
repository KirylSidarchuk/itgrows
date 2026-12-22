import { notFound, permanentRedirect } from "next/navigation"
import { noteCrawler } from "@/lib/crawler-log"
import { articleHref } from "@/lib/entry-attribution"
import Link from "next/link"
import { db } from "@/lib/db"
import { blogPosts } from "@/lib/db/schema"
import { and, desc, eq, isNull, ne, sql } from "drizzle-orm"
import sanitizeHtml from "sanitize-html"
import type { Metadata } from "next"
import AboutItGrows from "@/components/geo/AboutItGrows"
import { liveGuides, rankingGuides } from "@/components/geo/guide-data"
import { guideAlternates, keepReadingCandidates } from "@/lib/geo-guides"
import CompanyLine from "@/components/CompanyLine"
import ListingIntake from "@/components/ListingIntake"
import { BUSINESS_INTAKE_SLUGS, withCompanyAnchors } from "@/lib/listing-intake"
import { priceArticleText } from "@/lib/geo-price-article"
import { visitorPrice } from "@/lib/geo-price-server"
import PriceScope from "@/components/geo/PriceScope"
import { ORGANIZATION_SAME_AS } from "@/lib/entity"

const SITE_SLUG = "itgrows-business"
const BASE = "https://www.itgrows.ai"

function formatDate(date: Date, locale: string): string {
  return date.toLocaleDateString(locale, { year: "numeric", month: "long", day: "numeric" })
}

// The page around the article speaks the article's language. Articles are English or German
// (blog_posts.lang); any other language gets the English page.
const UI = {
  en: {
    dateLocale: "en-US",
    ogLocale: "en_US",
    allArticles: "All articles",
    updated: "Updated",
    minRead: "min read",
    ctaTitle: "Does ChatGPT name your business?",
    ctaText:
      "Enter your site: we ask ChatGPT and Perplexity five questions your buyers ask and show who they name instead of you. About 30 seconds.",
    ctaCheck: "Check my AI visibility →",
    ctaCrawlers: "Am I blocking AI crawlers?",
    keepReading: "Keep reading",
    rankings: "Our rankings",
    crumbBlog: "AI visibility guides",
    home: "ItGrows for Business",
    // Our site in the post's language (the GEO site is translated: /de, 2f44505).
    links: { home: "/", all: "/business/blog", check: "/business/ai-visibility-checker", crawlers: "/business/ai-crawler-checker" },
  },
  de: {
    dateLocale: "de-DE",
    ogLocale: "de_DE",
    allArticles: "Alle Artikel",
    updated: "Aktualisiert am",
    minRead: "Min. Lesezeit",
    ctaTitle: "Nennt ChatGPT Ihr Unternehmen?",
    ctaText:
      "Geben Sie Ihre Website ein: Wir stellen ChatGPT und Perplexity fünf Fragen, wie Ihre Kunden sie stellen, und zeigen, wen sie statt Ihnen nennen. Kostenlos, etwa 30 Sekunden.",
    ctaCheck: "Meine KI-Sichtbarkeit prüfen →",
    ctaCrawlers: "Sperre ich KI-Crawler aus?",
    keepReading: "Weiterlesen",
    rankings: "Unsere Rankings",
    crumbBlog: "Ratgeber KI-Sichtbarkeit",
    home: "ItGrows für Unternehmen",
    links: { home: "/de", all: "/business/blog#de", check: "/de/business/ai-visibility-checker", crawlers: "/de/business/ai-crawler-checker" },
  },
}
const uiFor = (lang: string | null) => UI[lang === "de" ? "de" : "en"]

// FAQPage data from the article's FAQ section (German articles head it "Häufig gestellte Fragen").
// The generator writes each question as a bold paragraph; the answer follows in the next paragraph
// or, in some articles, in the question's own paragraph. Older content used <h3> questions.
const FAQ_SECTION = /<h2[^>]*>[^<]*(?:frequently asked questions|\bfaqs?\b|häufig gestellte fragen|häufige fragen)[^<]*<\/h2>([\s\S]*)/i

function extractFaq(content: string): Array<{ question: string; answer: string }> {
  const section = content.match(FAQ_SECTION)?.[1]
  if (!section) return []
  const items: Array<{ question: string; answer: string }> = []
  const patterns = [
    /<p[^>]*>\s*<strong>([\s\S]*?)<\/strong>\s*(?:<\/p>\s*<p[^>]*>)?([\s\S]*?)<\/p>/gi,
    /<h3[^>]*>([\s\S]*?)<\/h3>\s*<p[^>]*>([\s\S]*?)<\/p>/gi,
  ]
  for (const pattern of patterns) {
    for (const m of section.matchAll(pattern)) {
      if (items.length >= 5) break
      const question = m[1].replace(/<[^>]+>/g, "").trim()
      const answer = m[2].replace(/<[^>]+>/g, "").trim()
      // Only genuine Q/A pairs: a question ends with "?", which skips bold lead-ins like "Note:".
      if (question.endsWith("?") && answer) items.push({ question, answer })
    }
    if (items.length > 0) break
  }
  return items
}

// Must run per request: a prerendered response is served from the CDN and never reaches the
// server, so crawler visits would be invisible.
export const dynamic = "force-dynamic"

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const [post] = await db
    .select()
    .from(blogPosts)
    .where(and(eq(blogPosts.slug, slug), eq(blogPosts.siteSlug, SITE_SLUG)))
  if (!post || post.redirectTo) return {}

  const imageUrl = `${BASE}/api/blog/image/${post.id}`
  // The same guide in the other language (lib/geo-guides.ts), as hreflang; app/sitemap.ts lists it too.
  const languages = guideAlternates(slug)
  const description = post.metaDescription ? priceArticleText(post.metaDescription, (await visitorPrice()).prices) : post.title
  return {
    title: post.title,
    description,
    keywords: Array.isArray(post.keywords) ? (post.keywords as string[]).join(", ") : undefined,
    alternates: {
      canonical: `${BASE}/business/blog/${slug}`,
      types: { "text/markdown": `${BASE}/business/blog/${slug}.md` },
      ...(languages ? { languages } : {}),
    },
    openGraph: {
      title: post.title,
      description,
      url: `${BASE}/business/blog/${slug}`,
      type: "article",
      locale: uiFor(post.lang).ogLocale,
      publishedTime: post.publishedAt.toISOString(),
      ...(post.updatedAt ? { modifiedTime: post.updatedAt.toISOString() } : {}),
      images: post.coverImageUrl ? [{ url: imageUrl, width: 1200, height: 630, alt: post.title }] : [],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description,
      images: post.coverImageUrl ? [imageUrl] : [],
    },
  }
}

export default async function BusinessBlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  // The real address, so the log says which guide a crawler read.
  void noteCrawler(`/business/blog/${slug}`)

  const [post] = await db
    .select()
    .from(blogPosts)
    .where(and(eq(blogPosts.slug, slug), eq(blogPosts.siteSlug, SITE_SLUG)))

  if (!post) notFound()
  if (post.redirectTo) permanentRedirect(post.redirectTo)

  const lang = post.lang ?? "en"
  const ui = uiFor(post.lang)

  // "Keep reading": the main guide, the definition of GEO and the next guides of this one's topic
  // (lib/geo-guides.ts), never the guide itself. The four newest articles used to stand here, so
  // every guide linked to the same four and the main ones got almost no links. Same language only: a
  // German reader offered English pages (or the reverse) has nowhere to go. A guide outside the
  // topics (a new one) or a short topic is filled up with the newest guides of its language.
  const guideLang = lang === "de" ? "de" : "en"
  const picked = (await liveGuides(keepReadingCandidates(slug, guideLang))).slice(0, 4)
  const newest =
    picked.length >= 4
      ? []
      : await db
          .select({ slug: blogPosts.slug, title: blogPosts.title })
          .from(blogPosts)
          .where(
            and(
              eq(blogPosts.siteSlug, SITE_SLUG),
              ne(blogPosts.slug, slug),
              isNull(blogPosts.redirectTo),
              sql`coalesce(${blogPosts.lang}, 'en') = ${lang}`,
            ),
          )
          .orderBy(desc(blogPosts.publishedAt))
          .limit(8)
  const related = [...picked, ...newest.filter((r) => !picked.some((p) => p.slug === r.slug))].slice(0, 4)
  // Our rankings of this language (lib/geo-guides.ts RANKINGS), 10 Dec 2026: since the 09.12.2026 home rebuild
  // they were linked only from /business/blog. Not the guide itself and not one already in "Keep reading".
  const rankings = (await rankingGuides(guideLang)).filter((r) => r.slug !== slug && !related.some((x) => x.slug === r.slug))

  // This visitor's price (the price test, lib/geo-pricing.ts) in the article's own price sentences, its
  // FAQ data included; the stored text and the markdown alternate stay as they are (lib/geo-price-article.ts).
  const { prices } = await visitorPrice()
  const content = priceArticleText(post.content, prices)
  const description = post.metaDescription ? priceArticleText(post.metaDescription, prices) : post.title

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description,
    datePublished: post.publishedAt.toISOString(),
    dateModified: (post.updatedAt ?? post.publishedAt).toISOString(),
    inLanguage: post.lang ?? "en",
    author: { "@type": "Organization", "@id": `${BASE}/#organization`, name: "ItGrows", url: BASE },
    publisher: {
      "@type": "Organization",
      "@id": `${BASE}/#organization`,
      name: "ItGrows",
      url: BASE,
      logo: { "@type": "ImageObject", url: `${BASE}/logo.jpg` },
      sameAs: [...ORGANIZATION_SAME_AS],
    },
    mainEntityOfPage: { "@type": "WebPage", "@id": `${BASE}/business/blog/${slug}` },
    ...(post.coverImageUrl ? { image: `${BASE}/api/blog/image/${post.id}` } : {}),
  }

  // Home > guides > this guide (10 Dec 2026: Search Console saw breadcrumbs on 4 pages, none on the guides).
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "ItGrows", item: `${BASE}${ui.links.home}` },
      { "@type": "ListItem", position: 2, name: ui.crumbBlog, item: `${BASE}/business/blog` },
      { "@type": "ListItem", position: 3, name: post.title, item: `${BASE}/business/blog/${slug}` },
    ],
  }

  const faqItems = extractFaq(content)

  const faqSchema =
    faqItems.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqItems.map((item) => ({
            "@type": "Question",
            name: item.question,
            acceptedAnswer: { "@type": "Answer", text: item.answer },
          })),
        }
      : null

  const wordCount = content.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length
  const readingTimeMin = Math.max(1, Math.round(wordCount / 200))

  return (
    <PriceScope>
    <div lang={lang} className="min-h-screen bg-[#f3f2f1] text-[#1b1916]">
      {/* app/layout.tsx takes <html lang> from this article's blog_posts.lang too (lib/guide-lang.ts); this
          tells search engines (Bing reads it) the page's language once more. React moves it into <head>. */}
      <meta httpEquiv="content-language" content={lang} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      {faqSchema && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      )}

      <header className="border-b border-black/10 px-4 sm:px-6 py-4 bg-[#f3f2f1]">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-4">
          <Link href={ui.links.home} className="flex items-center gap-2 text-lg font-bold bg-gradient-to-r from-violet-600 to-cyan-600 bg-clip-text text-transparent shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.jpg" className="h-7 w-7 rounded-lg" alt="ItGrows" />
            <span>ItGrows.ai</span>
          </Link>
          <Link href={ui.links.all} className="text-sm text-slate-600 hover:text-[#1b1916] transition-colors shrink-0">
            ← {ui.allArticles}
          </Link>
        </div>
      </header>

      <main className="px-4 sm:px-6 py-10 sm:py-12">
        <div className="max-w-3xl mx-auto">
          {post.coverImageUrl && (
            <div className="w-full h-56 sm:h-80 md:h-96 overflow-hidden rounded-2xl mb-8">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/api/blog/image/${post.id}`} alt={post.title} className="w-full h-full object-cover" />
            </div>
          )}

          <h1 className="text-3xl sm:text-4xl font-extrabold leading-tight mb-4">{post.title}</h1>

          <p className="text-[#1b1916]/60 text-sm mb-10">
            {formatDate(post.publishedAt, ui.dateLocale)}
            {post.updatedAt && (
              <>
                <span className="mx-2 opacity-40">·</span>
                {ui.updated} {formatDate(post.updatedAt, ui.dateLocale)}
              </>
            )}
            <span className="mx-2 opacity-40">·</span>
            {readingTimeMin} {ui.minRead}
          </p>

          <div
            className="article-content"
            dangerouslySetInnerHTML={{
              // The stored article starts with its own <h1>; the page already renders the title as one.
              __html: withCompanyAnchors(BUSINESS_INTAKE_SLUGS, slug, sanitizeHtml(content.replace(/^\s*<h1[^>]*>[\s\S]*?<\/h1>/i, ""), {
                allowedTags: sanitizeHtml.defaults.allowedTags.concat([
                  "img", "h1", "h2", "h3", "table", "thead", "tbody", "tr", "th", "td",
                ]),
                allowedAttributes: {
                  ...sanitizeHtml.defaults.allowedAttributes,
                  img: ["src", "alt", "class"],
                  // rel keeps "sponsored" on links to partners (Hikoo, 11 Dec 2026) and "noopener" on external links
                  a: ["href", "name", "target", "rel"],
                  "*": ["class"],
                },
              })),
            }}
          />

          {/* A ranking or comparison: companies write to us to be added or corrected (VOS 320). */}
          {BUSINESS_INTAKE_SLUGS.has(slug) && <ListingIntake lang={lang} className="mt-10" />}

          {/* The reason this blog exists. */}
          <div className="mt-12 rounded-2xl bg-white border-2 border-violet-200 p-6 sm:p-8 text-center">
            <h2 className="text-xl sm:text-2xl font-extrabold mb-2 tracking-tight">
              {ui.ctaTitle}
            </h2>
            <p className="text-slate-600 text-sm sm:text-base mb-6 max-w-lg mx-auto leading-relaxed">{ui.ctaText}</p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link
                href={articleHref(ui.links.check, slug)}
                className="inline-block rounded-xl bg-violet-600 hover:bg-violet-500 text-white px-8 py-3.5 text-sm font-semibold shadow-lg shadow-violet-600/30 transition-colors"
              >
                {ui.ctaCheck}
              </Link>
              <Link
                href={articleHref(ui.links.crawlers, slug)}
                className="inline-block rounded-xl border border-black/10 bg-white hover:bg-[#f8f7f6] px-8 py-3.5 text-sm font-semibold transition-colors"
              >
                {ui.ctaCrawlers}
              </Link>
            </div>
          </div>

          {related.length > 0 && (
            <div className="mt-12 pt-8 border-t border-black/10">
              <h2 className="text-sm font-bold uppercase tracking-widest text-slate-400 mb-5">{ui.keepReading}</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                {related.map((r) => (
                  <Link
                    key={r.slug}
                    href={`/business/blog/${r.slug}`}
                    className="block bg-white border border-black/10 rounded-2xl p-5 hover:border-violet-300 transition-colors"
                  >
                    <span className="font-semibold text-sm leading-snug">{r.title}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {rankings.length > 0 && (
            <div className="mt-10">
              <h2 className="text-sm font-bold uppercase tracking-widest text-slate-400 mb-4">{ui.rankings}</h2>
              <ul className="grid sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
                {rankings.map((r) => (
                  <li key={r.slug}>
                    <Link href={`/business/blog/${r.slug}`} className="text-violet-700 hover:underline leading-snug">
                      {r.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <AboutItGrows locale={guideLang} className="mt-12" />
        </div>
      </main>

      <footer className="border-t border-black/10 px-6 py-8 text-center text-slate-500 text-sm bg-[#ebe9e5]">
        <div className="max-w-6xl mx-auto">
          © 2026 ItGrows.ai ·{" "}
          <Link href={ui.links.home} className="hover:text-[#1b1916] transition-colors">{ui.home}</Link>{" · "}
          <Link href={ui.links.all} className="hover:text-[#1b1916] transition-colors">{ui.allArticles}</Link>
        </div>
        <CompanyLine className="mt-2" />
      </footer>
    </div>
    </PriceScope>
  )
}
