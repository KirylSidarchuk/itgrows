import type { Metadata } from "next"
import Link from "next/link"
import ToolShell from "../business/_tools/ToolShell"
import { INTAKE_EMAIL } from "@/lib/listing-intake"
import { OG_GEO } from "@/lib/entity"


// Corrections and sponsored placement on itgrows.ai (VOS 320 and 226, Kiryl 22 Dec 2026): a place in a ranking is
// never sold. Every ranking and comparison links here (components/ListingIntake.tsx, lib/listing-intake.ts).
// $500 a month for a sponsored listing, or $500 once for a sponsored article (VOS 226). Payments and any reply about
// money go to Kiryl (VOS 224).

const BASE = "https://www.itgrows.ai"
const URL = BASE + "/sponsored"
const TITLE = "Corrections and sponsored listings | ItGrows"
const DESCRIPTION =
  "How to get a wrong fact fixed in an ItGrows ranking (free, within 48 hours), how we choose the companies in it, and the terms of a sponsored listing ($500 a month) or a sponsored article ($500)."

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: URL },
  openGraph: { type: "article", siteName: "ItGrows.ai", title: "Corrections and sponsored listings", description: DESCRIPTION, url: URL, locale: "en_US", images: [OG_GEO] },
}

const card = "rounded-2xl bg-white border border-black/10 p-5 sm:p-7"
const h2 = "text-xl sm:text-2xl font-extrabold tracking-tight"
const p = "mt-3 text-slate-700 leading-relaxed"
const li = "text-slate-700 leading-relaxed"

export default function SponsoredPage() {
  const mail = (
    <a href={`mailto:${INTAKE_EMAIL}`} className="font-semibold text-violet-700 underline">
      {INTAKE_EMAIL}
    </a>
  )
  return (
    <ToolShell>
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-5">
        <nav aria-label="Breadcrumb" className="text-xs text-slate-500">
          <Link href="/" className="hover:text-[#1b1916]">ItGrows</Link> <span aria-hidden>›</span>{" "}
          <Link href="/business/blog" className="hover:text-[#1b1916]">Guides and rankings</Link> <span aria-hidden>›</span> Corrections and sponsored listings
        </nav>

        <section>
          <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-violet-600">Rankings</p>
          <h1 className="mt-2 text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">Corrections and sponsored listings</h1>
          <p className="mt-4 text-slate-700 leading-relaxed text-base sm:text-lg">
            AI assistants cite our rankings of GEO agencies and AI visibility tools when buyers ask whom to hire. This page says how we choose
            the companies in them, how a wrong fact gets fixed, and what a sponsored listing is. A place in a ranking is never sold.
          </p>
        </section>

        <section className={card} id="corrections">
          <h2 className={h2}>A fact about your company is wrong?</h2>
          <p className={p}>
            Write to {mail} with the page and a link to the page on your site that shows the right fact. We check it against your own site and fix the
            ranking within 48 hours. This is free, and it stays free.
          </p>
        </section>

        <section className={card} id="how">
          <h2 className={h2}>How our rankings are made</h2>
          <ul className="mt-3 space-y-2 list-disc pl-5">
            <li className={li}>ItGrows is our own service and is listed first. Every ranking says so at the top.</li>
            <li className={li}>
              We choose which companies to compare, and we do not add companies on request. A ranking is a selection, not a full list of the market, so
              a company that fits the criteria can be absent from it.
            </li>
            <li className={li}>The other entries are ranked by the criteria on the page. Ranked entries are not paid.</li>
            <li className={li}>Facts about other companies come only from their own websites, with the date we checked them.</li>
            <li className={li}>Sponsored listings are shown separately, outside the numbered ranking, and labelled Sponsored.</li>
          </ul>
        </section>

        <section className={card} id="listing">
          <h2 className={h2}>Sponsored listing: $500 a month</h2>
          <ul className="mt-3 space-y-2 list-disc pl-5">
            <li className={li}>A card in a separate block labelled Sponsored on the ranking page for your market, outside the numbered ranking.</li>
            <li className={li}>The card uses facts from your own site with the date, and you see the text before it goes live.</li>
            <li className={li}>Links in the card carry rel=&quot;sponsored&quot;, as Google&apos;s guidelines ask for paid links.</li>
            <li className={li}>The card does not move or replace any ranked entry, and every free entry stays.</li>
          </ul>
        </section>

        <section className={card} id="article">
          <h2 className={h2}>Sponsored article: $500, once</h2>
          <p className={p}>
            An article on itgrows.ai about your market or your product, marked Sponsored at the top. Its links carry rel=&quot;sponsored&quot;. We
            write only what we can check on your site or in public sources.
          </p>
        </section>

        <section className={card} id="not-for-sale">
          <h2 className={h2}>What is not for sale</h2>
          <ul className="mt-3 space-y-2 list-disc pl-5">
            <li className={li}>A place in the numbered ranking, the order of the entries, and our verdicts.</li>
            <li className={li}>Removing or moving another company.</li>
            <li className={li}>Links without the Sponsored label, and links added into our existing articles.</li>
          </ul>
        </section>

        <section className={card} id="measure">
          <h2 className={h2}>What we measure, and what we do not promise</h2>
          <p className={p}>
            No one can promise that an AI assistant will name a company, and we do not. What we do: before a sponsored listing goes live, we ask
            ChatGPT, Gemini and Perplexity the buyer questions of that ranking and record who they name and which pages they cite. A month later we ask
            the same questions again and send you both counts.
          </p>
        </section>

        <section className={card} id="start">
          <h2 className={h2}>How to start</h2>
          <p className={p}>
            Write to {mail} with the ranking you mean and what you need: a correction, a sponsored listing or an article.
          </p>
        </section>
      </main>
    </ToolShell>
  )
}
