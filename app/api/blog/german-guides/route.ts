import { and, eq, isNull } from "drizzle-orm"
import { db } from "@/lib/db"
import { blogPosts } from "@/lib/db/schema"

// The German guides of /business/blog (blog_posts.lang = "de"), for middleware.ts: it has no database, and marks
// these German (the language header and Content-Language: de) without a list kept by hand (site audit
// 10 Dec 2026). Slugs only, all of them public in the sitemap. Cached at the CDN for 5 minutes.
export const dynamic = "force-dynamic"

export async function GET() {
  const rows = await db
    .select({ slug: blogPosts.slug })
    .from(blogPosts)
    .where(and(eq(blogPosts.siteSlug, "itgrows-business"), eq(blogPosts.lang, "de"), isNull(blogPosts.redirectTo)))
  return Response.json(
    { de: rows.map((r) => r.slug) },
    { headers: { "Cache-Control": "public, max-age=0, s-maxage=300, stale-while-revalidate=3600" } },
  )
}
