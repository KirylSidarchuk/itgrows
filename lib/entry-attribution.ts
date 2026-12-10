// Which article (or campaign) brought a visitor to a check, a sign-up or a payment (№95, agent-strategy
// 10.12: "нужно видеть, с какой статьи пришёл лид"). Most visitors never accept cookies and have no anon_id,
// so the event itself carries where it came from. Nothing is written to the browser: the landing page's
// utm and the previous page of this tab live in module memory and are gone on reload.

const UTM = ["utm_source", "utm_medium", "utm_content"] as const

let landing: Record<string, string> | null = null
let landingPath = ""
let current = ""
let previous = ""

function utmOf(search: string): Record<string, string> {
  const out: Record<string, string> = {}
  try {
    const q = new URLSearchParams(search)
    for (const k of UTM) {
      const v = q.get(k)
      if (v) out[k] = v.slice(0, 120)
    }
  } catch {
    /* a malformed query string is not worth failing over */
  }
  return out
}

// Called by components/Analytics.tsx on every page view, SPA route changes included.
export function notePage(path: string) {
  if (typeof window === "undefined") return
  if (landing === null) {
    landing = utmOf(location.search)
    landingPath = path
  }
  if (path !== current) {
    previous = current
    current = path
  }
}

// A same-site referrer's path; another site's address is left out (it can carry search terms).
function referrerPath(): string {
  try {
    const r = new URL(document.referrer)
    const own = (h: string) => h.replace(/^www\./, "")
    return own(r.hostname) === own(location.hostname) ? r.pathname : ""
  } catch {
    return ""
  }
}

// utm_source, utm_medium, utm_content of this page, else of the page the visit landed on;
// ref_path: the page before this one in the tab (or a same-site referrer); landing_path.
export function entryProps(): Record<string, string> {
  if (typeof window === "undefined") return {}
  const here = utmOf(location.search)
  const utm = Object.keys(here).length ? here : (landing ?? {})
  const ref = previous || referrerPath()
  return {
    ...utm,
    ...(ref && ref !== location.pathname ? { ref_path: ref.slice(0, 200) } : {}),
    ...(landingPath && landingPath !== location.pathname ? { landing_path: landingPath.slice(0, 200) } : {}),
  }
}

// The template's own call-to-action links in an article: the article is named in the link.
export function articleHref(href: string, slug: string): string {
  const sep = href.includes("?") ? "&" : "?"
  return `${href}${sep}utm_source=blog&utm_medium=article&utm_content=${encodeURIComponent(slug)}`
}
