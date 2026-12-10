import { headers } from "next/headers"
import { cache } from "react"
import { and, eq } from "drizzle-orm"
import { db } from "@/lib/db"
import { blogPosts } from "@/lib/db/schema"
import { GUIDE_HEADER } from "@/lib/geo-guides"

const SITE_SLUG = "itgrows-business"
const SLUG = /^[a-z0-9-]{1,200}$/

/**
 * The language of the guide this request shows, from the article itself (blog_posts.lang: "de" is German,
 * anything else English), or null when the request is not a guide page (middleware.ts names the guide of
 * /business/blog/<slug> in GUIDE_HEADER) or the guide is not found. app/layout.tsx renders <html lang> from it,
 * so a German guide is German from its first request without any list kept by hand (site audit 10 Dec 2026).
 * A database error gives null too: the layout then falls back to the language header, as before.
 */
export const guidePageLang = cache(async (): Promise<"de" | "en" | null> => {
  const slug = (await headers()).get(GUIDE_HEADER)
  if (!slug || !SLUG.test(slug)) return null
  try {
    const [row] = await db
      .select({ lang: blogPosts.lang })
      .from(blogPosts)
      .where(and(eq(blogPosts.slug, slug), eq(blogPosts.siteSlug, SITE_SLUG)))
      .limit(1)
    if (!row) return null
    return row.lang === "de" ? "de" : "en"
  } catch {
    return null
  }
})
