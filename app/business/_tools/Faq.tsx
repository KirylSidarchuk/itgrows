import { getT } from "@/lib/i18n/server"
import toolShellNs from "@/lib/i18n/messages/toolShell"

// FAQ block plus its FAQPage markup, from one list so the two never drift apart. The list comes
// already translated from the page; only the heading is read here, in the request's language.
export interface QA {
  q: string
  a: string
}

export function faqSchema(items: QA[]) {
  return {
    "@type": "FAQPage",
    mainEntity: items.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  }
}

export default async function Faq({ items, collapsed = false }: { items: QA[]; collapsed?: boolean }) {
  const m = await getT(toolShellNs)
  if (collapsed)
    return (
      <section className="mt-12">
        <h2 className="text-2xl font-extrabold tracking-tight mb-5 text-center">{m.faqTitle}</h2>
        <div className="max-w-[720px] mx-auto space-y-2.5">
          {items.map((f) => (
            <details key={f.q} className="bg-white border border-black/10 rounded-2xl overflow-hidden group">
              <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden px-5 py-4 font-semibold flex items-center justify-between gap-4">
                <h3>{f.q}</h3>
                <span className="text-violet-600 text-xl shrink-0 leading-none transition-transform group-open:rotate-45" aria-hidden>+</span>
              </summary>
              <p className="px-5 pb-5 text-slate-700 leading-relaxed">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    )
  return (
    <section className="mt-12">
      <h2 className="text-2xl font-extrabold tracking-tight mb-5">{m.faqTitle}</h2>
      <div className="space-y-5">
        {items.map((f) => (
          <div key={f.q}>
            <h3 className="font-bold">{f.q}</h3>
            <p className="text-slate-700 mt-1 leading-relaxed">{f.a}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
