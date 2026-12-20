import { db } from "@/lib/db"
import { blogPosts } from "@/lib/db/schema"
import { and, eq } from "drizzle-orm"
import { noteCrawler } from "@/lib/crawler-log"
import { priceArticleText } from "@/lib/geo-price-article"
import { MD_NEGOTIATED_HEADER } from "@/lib/md-negotiation"

// Clean markdown alternates for every article, at /blog/{slug}.md
// An assistant fetching the HTML page has to carry a navigation bar, a cookie banner and a
// pricing footer through its context window before it reaches the argument. This serves the
// article and nothing else — the same technique our sister site uses, where the answer-engine
// crawlers now outnumber Googlebot by two orders of magnitude.

// Must run per request: a prerendered response is served from the CDN and never
// reaches the server, so crawler visits would be invisible.
export const dynamic = "force-dynamic"

export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params
  // Asked for at the article's own address with "Accept: text/markdown" (middleware.ts), not at .md.
  const negotiated = req.headers.get(MD_NEGOTIATED_HEADER) === "1"
  void noteCrawler(`/blog/${slug}.md`, negotiated ? { via: "accept" } : undefined)

  const [post] = await db
    .select({
      title: blogPosts.title,
      content: blogPosts.content,
      metaDescription: blogPosts.metaDescription,
      publishedAt: blogPosts.publishedAt,
      redirectTo: blogPosts.redirectTo,
    })
    .from(blogPosts)
    .where(and(eq(blogPosts.slug, slug), eq(blogPosts.siteSlug, "itgrows")))
    .limit(1)

  if (!post) {
    return new Response("Not found\n", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    })
  }

  // A merged post at the article's address: on to the post it was merged into, as the page does.
  if (negotiated && post.redirectTo) {
    return new Response(null, {
      status: 308,
      headers: { Location: `https://www.itgrows.ai${post.redirectTo}`, Vary: "Accept", "Cache-Control": "private, no-store" },
    })
  }

  const published = post.publishedAt
    ? new Date(post.publishedAt).toISOString().slice(0, 10)
    : ""

  const body = [
    `# ${post.title}`,
    post.metaDescription ? `\n> ${post.metaDescription}` : "",
    published ? `\nPublished: ${published}` : "",
    `Source: https://www.itgrows.ai/blog/${slug}`,
    "\n---\n",
    priceArticleText(post.content),
  ]
    .filter(Boolean)
    .join("\n")

  const headers = new Headers({
      "Content-Type": "text/markdown; charset=utf-8",
      // At the article's address the answer depends on Accept: no shared cache may keep it.
      "Cache-Control": negotiated ? "private, no-store" : "public, max-age=3600, s-maxage=3600",
      // The HTML article is the page to index; this is its plain-text copy.
      Link: `<https://www.itgrows.ai/blog/${slug}>; rel="canonical"`,
      ...(negotiated ? { Vary: "Accept" } : {}),
  })
  // At "<slug>.md" (not negotiated): keep the copy out of Bing's and Google's search index. On 30 Nov 2026
  // Bing had indexed the .md copy instead of the article for 9 articles of /business/blog (rel=canonical
  // above is only a hint), and the copies get no impressions or Copilot citations. Only these two crawlers:
  // OpenAI's, Anthropic's and the other AI crawlers keep reading and indexing the copy.
  if (!negotiated) {
    headers.append("X-Robots-Tag", "bingbot: noindex")
    headers.append("X-Robots-Tag", "googlebot: noindex")
  }
  return new Response(body, { headers })
}
