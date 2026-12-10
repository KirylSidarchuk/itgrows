import Link from "next/link"
import { t } from "@/lib/i18n/messages"
import growthGuarantee from "@/lib/i18n/messages/growthGuarantee"
import siteFooter from "@/lib/i18n/messages/siteFooter"
import { localePath } from "@/lib/i18n/paths"
import { rich } from "@/lib/i18n/rich"
import { getLocale } from "@/lib/i18n/server"
import { GUIDE_SLUGS, RANKINGS } from "@/lib/geo-guides"
import CompanyLine from "@/components/CompanyLine"
import DoNotSellLink from "@/components/consent/DoNotSellLink"
import LanguageSwitcher from "@/components/i18n/LanguageSwitcher"

// The footer of the public pages ("/"; /business redirects there). Short on purpose: what ItGrows is
// in one line, then the way around the site. The long description lives on /about.
// A server component that reads the page's language itself (lib/i18n/server), so any page can use it
// as it is; labels in lib/i18n/messages/siteFooter.ts. Links to the public GEO pages keep the language.
// Since 30 Oct 2026 the last line is the growth guarantee's footnote (growthGuarantee.ts footnote): the
// one place on the page with its condition and the link to /terms#growth-guarantee (English only, the
// same address in every language). The guarantee's line higher up the page carries only the "*".

type M = (typeof siteFooter)["en"]

// `en`: the address in English when it differs: the pricing page /pricing exists in English only (26 Nov 2026),
// so the other languages keep the pricing block of their own home page. The method and the apps pages are
// English only too; their labels say so in the other languages.
// `de`: the address on German pages when it differs: "guides" links the German guide and ranking there.
// "guides" (10 Dec 2026, site audit): since the 09.12.2026 rebuild the home page linked no guide and no ranking
// (decision №93 kept the page itself; links in the footer are allowed). Two main guides and our two main rankings
// (lib/geo-guides.ts): the first of RANKINGS in each language.
const G = "/business/blog/"
const COLUMNS: { title: keyof M["titles"]; links: { href: string; en?: string; de?: string; label: keyof M["links"] }[] }[] = [
  {
    title: "geo",
    links: [
      { href: "/#geo-check", label: "check" },
      { href: "/#geo-pricing", en: "/pricing", label: "pricing" },
      { href: "/business/sample-report", label: "sample" },
      { href: "/business/how-we-measure-ai-visibility", label: "method" },
      { href: "/business/geo-for-apps", label: "apps" },
      { href: "/agentic-growth", label: "agents" },
      { href: "/business/blog", label: "guides" },
    ],
  },
  {
    title: "tools",
    links: [
      { href: "/business/ai-visibility-checker", label: "visibilityChecker" },
      { href: "/business/ai-crawler-checker", label: "crawlerChecker" },
    ],
  },
  {
    title: "guides",
    links: [
      { href: G + GUIDE_SLUGS.pillar, de: G + GUIDE_SLUGS["de-pillar"], label: "guidePillar" },
      { href: G + GUIDE_SLUGS["what-is-geo"], de: G + GUIDE_SLUGS["de-geo-seo"], label: "guideGeo" },
      { href: G + RANKINGS.en[0], de: G + RANKINGS.de[0], label: "rankingAgencies" },
      { href: G + RANKINGS.en[1], de: G + RANKINGS.de[1], label: "rankingCheckers" },
    ],
  },
  {
    title: "linkedin",
    links: [
      { href: "/personal", label: "posts" },
      { href: "/company", label: "companyPages" },
      { href: "/reddit", label: "reddit" },
      { href: "/blog", label: "blog" },
    ],
  },
  {
    title: "company",
    links: [
      { href: "/about", label: "about" },
      { href: "/privacy", label: "privacy" },
      { href: "/terms", label: "terms" },
    ],
  },
]

// langSwitch (09.12.2026 rebuild): "/" hides the language switcher in its header on a phone and shows it here.
export default async function SiteFooter({ langSwitch = false }: { langSwitch?: boolean } = {}) {
  const locale = await getLocale()
  const m = t(locale, siteFooter)
  const g = t(locale, growthGuarantee)
  return (
    <footer className="bg-[#1b1916] text-slate-400 px-4 sm:px-6 pt-14 pb-8">
      <div className="max-w-6xl mx-auto">
        <div className="grid gap-10 lg:grid-cols-[1.4fr_repeat(5,1fr)]">
          <div className="max-w-xs">
            <Link href={localePath(locale, "/")} className="inline-flex items-center gap-2 text-lg font-bold text-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.jpg" className="h-8 w-8 rounded-lg" alt="ItGrows logo" />
              ItGrows.ai
            </Link>
            <p className="mt-4 text-sm leading-relaxed">{m.tagline}</p>
            {langSwitch && (
              <div className="mt-4 sm:hidden">
                <LanguageSwitcher />
              </div>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-8 lg:contents">
            {COLUMNS.map((c) => (
              <nav key={c.title} aria-label={m.titles[c.title]}>
                <p className="text-[11px] uppercase tracking-[0.14em] font-bold text-slate-500">{m.titles[c.title]}</p>
                <ul className="mt-4 space-y-2.5 text-sm">
                  {c.links.map((l) => (
                    <li key={l.href}>
                      <Link href={localePath(locale, (locale === "en" && l.en) || (locale === "de" && l.de) || l.href)} className="hover:text-white transition-colors">{m.links[l.label]}</Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>
        <div className="mt-12 pt-6 border-t border-white/10 text-xs text-slate-500">
          <p>
            © 2026 ItGrows.ai · {m.foundedBy}{" "}
            <a href="https://kiryls.com/" className="hover:text-white underline-offset-2 hover:underline">
              {m.founderName}
            </a>
          </p>
          <CompanyLine className="mt-1.5" linkClassName="hover:text-white" />
          <p className="mt-1.5">
            <DoNotSellLink label={m.doNotSell} done={m.doNotSellDone} className="hover:text-white underline-offset-2 hover:underline" />
          </p>
          {/* The growth guarantee's footnote, the last line of the page: the "*" of its line above (hero,
              plan card, FAQ, #apply) points here. */}
          <p className="mt-3 text-[11px] leading-relaxed text-slate-400">
            {rich(g.footnote, {
              link: (c) => (
                <Link href="/terms#growth-guarantee" className="underline hover:text-white">
                  {c}
                </Link>
              ),
            })}
          </p>
        </div>
      </div>
    </footer>
  )
}
