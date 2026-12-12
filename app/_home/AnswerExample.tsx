// 12.12.2026 first screen (funnel review 06.12, 7_funnel.md part 1): show the feeling before asking for the
// website. A real ChatGPT answer from our own check on 11 Dec 2026 (run e1c0d856, "Which dentist in Dallas, Texas
// is best for dental implants?"), quoted as it came back, with the businesses it named highlighted. The answer stays
// in English on every language: it is a quote, not our copy. Labels around it are translated (homeV2.ex*).
const QUESTION = "Which dentist in Dallas is best for dental implants?"
const NAMES = ["The Dental Implant Center", "ARCHPOINT Implant Dentistry"]
const ANSWER =
  "There isn’t one universally “best” dentist for dental implants in Dallas, but The Dental Implant Center and ARCHPOINT Implant Dentistry look like two of the strongest options based on specialization, credentials, and public reputation."

function highlight(text: string) {
  const parts: (string | { name: string })[] = []
  let rest = text
  while (rest) {
    let at = -1
    let hit = ""
    for (const n of NAMES) {
      const i = rest.indexOf(n)
      if (i >= 0 && (at < 0 || i < at)) { at = i; hit = n }
    }
    if (at < 0) { parts.push(rest); break }
    if (at > 0) parts.push(rest.slice(0, at))
    parts.push({ name: hit })
    rest = rest.slice(at + hit.length)
  }
  return parts.map((p, i) =>
    typeof p === "string" ? p : (
      <mark key={i} className="bg-violet-100 text-violet-800 font-semibold rounded px-0.5">{p.name}</mark>
    ),
  )
}

export default function AnswerExample({ asks, missing, note }: { asks: string; missing: string; note: string }) {
  return (
    <figure className="mt-3 mb-3.5 sm:mt-5 sm:mb-5 text-left rounded-2xl border border-slate-200 bg-white shadow-sm px-3 py-2.5 sm:p-5" aria-label={note}>
      <div className="flex justify-end">
        <p className="max-w-[85%] rounded-2xl rounded-br-md bg-slate-100 px-3 py-2 text-[13px] sm:text-sm text-slate-800">
          <span className="block text-[11px] text-slate-500">{asks}</span>
          {QUESTION}
        </p>
      </div>
      <blockquote className="mt-2 flex gap-2.5 text-[13px] leading-5 sm:text-[15px] sm:leading-6 text-slate-800">
        <span aria-hidden className="mt-0.5 h-6 w-6 shrink-0 rounded-full bg-slate-900 text-white text-[10px] font-bold flex items-center justify-center">AI</span>
        <span>{highlight(ANSWER)}</span>
      </blockquote>
      <p className="mt-2 sm:mt-3 rounded-lg bg-rose-50 px-3 py-1 sm:py-1.5 text-[13px] sm:text-sm font-semibold text-rose-700">✕ {missing}</p>
      <figcaption className="mt-1 sm:mt-2 text-[11px] text-slate-400">{note}</figcaption>
    </figure>
  )
}
