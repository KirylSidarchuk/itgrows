import type { ReactNode } from "react"
import Link from "next/link"
import type { Locale } from "@/lib/i18n/config"
import { t } from "@/lib/i18n/messages"
import { formatNumber } from "@/lib/i18n/format"
import homeV2 from "@/lib/i18n/messages/homeV2"

// Real results on "/", right under the check. 09.12.2026 copy and design pass (8_copy_design.md block 3): three
// cards, a big number and its caption each; the source line and "How we measure" under them. The conditions (our
// own products, the practice shown without its name, how the 80 answers are counted) are on the method page.
// Every figure is from the GEO Results Update of 25 Nov 2026 (Google Search Console to 23 Nov 2026, our own count
// of 80 answers). 181 → 3,928 are Google AI-answer impressions (Search Console), not all impressions.
// FreightSizer is our own product and says so; it is never shown as a client.
const D = {
  ortho: { before: 181, after: 3928 },
  firma: { before: 8, after: 17 },
  freight: { customers: 2 },
} as const

export default function Cases({ locale, id, cta }: { locale: Locale; id?: string; cta?: ReactNode }) {
  const m = t(locale, homeV2)
  const n = (x: number) => formatNumber(locale, x)
  const times = formatNumber(locale, D.ortho.after / D.ortho.before, { maximumFractionDigits: 1 })
  const card = "rounded-2xl bg-white border border-black/10 p-6 flex flex-col"
  // One number size for all three cards (Kiryl 09.12: «смотри как криво», cards were 2:1:1 with 64px vs 48px).
  const big = "text-[44px] leading-none md:text-[44px] lg:text-[56px] font-extrabold tabular-nums text-violet-700 whitespace-nowrap"
  return (
    <section id={id} className="px-4 sm:px-6 py-14 sm:py-24 scroll-mt-16">
      <div className="max-w-[1040px] mx-auto">
        <h2 className="text-[28px] leading-[34px] sm:text-4xl sm:leading-[44px] font-extrabold tracking-tight text-center">{m.casesH2}</h2>
        <div className="mt-6 sm:mt-10 grid gap-4 md:grid-cols-3">
          <div className={`${card} hover:border-violet-300`}>
            <p className="text-sm font-semibold text-slate-600">{m.orthoName}</p>
            <p className={`mt-3 ${big}`}>{times}×</p>
            <p className="mt-3 text-base text-slate-700">{m.orthoCap}</p>
            <p className="mt-1 text-sm text-slate-500 tabular-nums">
              {n(D.ortho.before)} → {n(D.ortho.after)}
            </p>
          </div>
          <a href="https://firma-ausland.de" target="_blank" rel="noopener" data-case="firma" className={`${card} hover:border-violet-300`}>
            <p className="text-sm font-semibold text-slate-600">firma-ausland.de</p>
            <p className={`mt-3 ${big}`}>
              {n(D.firma.before)} → {n(D.firma.after)}
            </p>
            <p className="mt-3 text-base text-slate-700">{m.firmaCap}</p>
          </a>
          <a href="https://freightsizer.ai" target="_blank" rel="noopener" data-case="freight" className={`${card} hover:border-violet-300`}>
            <p className="text-sm font-semibold text-slate-600">FreightSizer</p>
            <p className={`mt-3 ${big}`}>{n(D.freight.customers)}</p>
            <p className="mt-3 text-base text-slate-700">{m.freightCap}</p>
          </a>
        </div>
        <p className="mt-5 text-center text-sm text-slate-500">
          {m.casesNote}{" "}
          <Link href="/business/how-we-measure-ai-visibility" className="font-semibold text-violet-700 hover:underline">
            {m.howMeasure}
          </Link>
        </p>
        {cta}
      </div>
    </section>
  )
}
