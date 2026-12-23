import type { Metadata } from "next"
import ToolShell from "../_tools/ToolShell"
import { noteCrawler } from "@/lib/crawler-log"
import { ladderLabels } from "@/lib/geo-pricing"
import ladderMessages from "@/lib/i18n/messages/ladder"
import { t } from "@/lib/i18n/messages"
import growthGuarantee from "@/lib/i18n/messages/growthGuarantee"
import pricingPlans from "@/lib/i18n/messages/pricingPlans"

// The page for plastic and aesthetic surgeons, in German only (14 Dec 2026, Kiryl: the Google Ads test for private
// practices like our German clients, "да, запускай вместо текущей"). Built like /business/kieferorthopaedie.
// middleware.ts marks it German (GERMAN_PAGES), so the layout renders <html lang="de"> and ToolShell its German header.
//
// What it shows is real: a quick check we ran on 14 Dec 2026 (5 questions about plastic surgery in Düsseldorf,
// ChatGPT, Gemini and Perplexity with web search, each asked twice: 30 answers; /root/geo_check/sample_check.py, the
// answers in /root/geo_check/state/sample/aesth-duesseldorf-2026-12-14-2026-12-14.json on itgrows-vm). Names are
// numbered, not shown. Spellings merged by surname or clinic name. It is a sample, not a client case.
// The plan, its prices and the guarantee come from the same sources as the home page.
//
// The ads come here with ?utm_source=gads-de-aesth; the report and call buttons carry that mark on. A click on the
// Calendly link counts as the "Book call click" conversion (components/AdsConversion.tsx).

const PATH = "/business/aesthetische-chirurgie"
const MAIL = "kiryl@itgrows.ai"

export const metadata: Metadata = {
  title: "KI-Sichtbarkeit für Plastische und Ästhetische Chirurgie | ItGrows",
  description:
    "Wen nennen ChatGPT, Gemini und Perplexity, wenn Patientinnen nach einem Schönheitschirurgen in ihrer Stadt fragen? Ein echter Schnellcheck für Düsseldorf und was der Plan für Praxen enthält.",
  alternates: { canonical: PATH },
  openGraph: {
    title: "Wird Ihre Praxis genannt, wenn Patientinnen ChatGPT fragen?",
    description: "Ein echter Schnellcheck: 30 KI-Antworten zur Plastischen Chirurgie in Düsseldorf.",
    url: PATH,
    locale: "de_DE",
    type: "website",
  },
}

// 14 Dec 2026: the five questions as asked.
const QUESTIONS = [
  "Welcher Schönheitschirurg in Düsseldorf ist gut für eine Lidstraffung?",
  "Welche Praxis für plastische Chirurgie in Düsseldorf empfiehlst du für eine Brustvergrößerung?",
  "Wo bekomme ich in Düsseldorf ein gutes Facelift?",
  "Welcher Facharzt für Plastische und Ästhetische Chirurgie in Düsseldorf macht Fettabsaugung?",
  "Wo bekomme ich in Düsseldorf eine Zweitmeinung vor einer Schönheitsoperation?",
]

// The nine names given most often (everyone named in 5 or more), of 57 named at all, in how many of the 30 answers each appeared,
// and by which assistant (out of 10 answers each).
const TOP: { n: number; chatgpt: number; gemini: number; perplexity: number }[] = [
  { n: 12, chatgpt: 3, gemini: 7, perplexity: 2 },
  { n: 8, chatgpt: 0, gemini: 4, perplexity: 4 },
  { n: 7, chatgpt: 1, gemini: 4, perplexity: 2 },
  { n: 7, chatgpt: 0, gemini: 5, perplexity: 2 },
  { n: 6, chatgpt: 2, gemini: 2, perplexity: 2 },
  { n: 6, chatgpt: 2, gemini: 1, perplexity: 3 },
  { n: 5, chatgpt: 0, gemini: 5, perplexity: 0 },
  { n: 5, chatgpt: 0, gemini: 3, perplexity: 2 },
  { n: 5, chatgpt: 3, gemini: 0, perplexity: 2 },
]

const card = "rounded-2xl bg-white border border-black/10 p-5 sm:p-7"
const btnDark = "inline-block text-center rounded-xl bg-[#1b1916] text-white hover:bg-black px-5 py-3 text-sm font-bold"
const btnLight = "inline-block text-center rounded-xl bg-white text-[#1b1916] border border-black/15 hover:bg-violet-50 px-5 py-3 text-sm font-bold"

function mailto(subject: string, body: string) {
  return `mailto:${MAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}

const START = mailto(
  "START: Plan für meine Praxis",
  "START\n\nPraxis:\nWebsite:\nRechnungsadresse:\nUSt-IdNr. (falls vorhanden):\nMonatlich oder 3 Monate im Voraus:\n",
)

function mark(raw: string | string[] | undefined) {
  const v = (Array.isArray(raw) ? raw[0] : raw) ?? ""
  return /^[a-z0-9-]{1,40}$/.test(v) ? v : "aesth-page"
}

export default async function AesthetischeChirurgiePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const q = await searchParams
  const source = mark(q.utm_source)
  const medium = source === "aesth-page" ? "site" : source.startsWith("gads") ? "cpc" : "outreach"
  const report = `/de/business/ai-visibility-checker?utm_source=${source}&utm_medium=${medium}&utm_campaign=de-aesth`
  const call = `https://calendly.com/kiryl-sidarchuk/itgrows?utm_source=${source}&utm_medium=${medium}&utm_campaign=de-aesth`
  void noteCrawler(PATH)
  const plan = t("de", pricingPlans)
  const g = t("de", growthGuarantee)
  // The ladder since 21 Dec 2026 (VOS 204/205, lib/geo-pricing.ts LADDER).
  const p = ladderLabels("de")
  const lad = t("de", ladderMessages)

  return (
    <ToolShell guaranteeFootnote>
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-5">
        <section className="rounded-2xl bg-[#1b1916] text-white p-6 sm:p-8">
          <p className="text-[11px] font-bold uppercase tracking-wide text-violet-300">Für Praxen der Plastischen und Ästhetischen Chirurgie</p>
          <h1 className="mt-2 text-2xl sm:text-4xl font-extrabold tracking-tight">
            Patientinnen fragen ChatGPT nach einem Schönheitschirurgen. Wird Ihre Praxis genannt?
          </h1>
          <p className="mt-3 text-white/80 leading-relaxed max-w-2xl">
            Wir haben es für Düsseldorf ausprobiert: fünf typische Fragen zu Lidstraffung, Brust, Facelift, Fettabsaugung und
            Zweitmeinung, drei KI-Assistenten, jede Frage zweimal. In 30 Antworten fielen 57 verschiedene Namen von Praxen,
            Kliniken und Ärzten. Eine Klinik kam in 12 der 30 Antworten vor, die meisten anderen in einer oder zwei.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <a href={report} className="inline-block text-center rounded-xl bg-white text-[#1b1916] hover:bg-violet-50 px-5 py-3 text-sm font-bold">
              Prüfen, ob ChatGPT meine Praxis nennt
            </a>
            <a href={call} className="inline-block text-center rounded-xl border border-white/30 text-white hover:bg-white/10 px-5 py-3 text-sm font-bold">
              30 Minuten sprechen
            </a>
          </div>
        </section>

        <section className={card} id="beispiel">
          <p className="text-[11px] font-bold uppercase tracking-wide text-violet-700">Beispiel · Schnellcheck Düsseldorf · 14. Dezember 2026 · kein Kundenfall</p>
          <h2 className="mt-1 text-xl sm:text-2xl font-extrabold">Wen die KI in Düsseldorf für Schönheitsoperationen nennt</h2>
          <p className="mt-2 text-sm text-slate-600">Die fünf Fragen, so wie wir sie gestellt haben, ohne den Namen einer Praxis:</p>
          <ol className="mt-2 list-decimal pl-5 text-sm space-y-1">
            {QUESTIONS.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ol>
          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-sm min-w-[480px]">
              <thead>
                <tr className="text-left text-slate-500 border-b border-black/10">
                  <th className="py-2 pr-3 font-semibold">Praxis oder Klinik</th>
                  <th className="py-2 pr-3 font-semibold">Genannt in</th>
                  <th className="py-2 pr-3 font-semibold">ChatGPT</th>
                  <th className="py-2 pr-3 font-semibold">Gemini</th>
                  <th className="py-2 font-semibold">Perplexity</th>
                </tr>
              </thead>
              <tbody>
                {TOP.map((r, i) => (
                  <tr key={i} className="border-b border-black/5">
                    <td className="py-2 pr-3 font-semibold">Nr. {i + 1}</td>
                    <td className="py-2 pr-3">{r.n} von 30 Antworten</td>
                    <td className="py-2 pr-3">{r.chatgpt} von 10</td>
                    <td className="py-2 pr-3">{r.gemini} von 10</td>
                    <td className="py-2">{r.perplexity} von 10</td>
                  </tr>
                ))}
                <tr>
                  <td className="py-2 pr-3 text-slate-500">48 weitere Namen</td>
                  <td className="py-2 pr-3 text-slate-500" colSpan={4}>je 1 bis 4 von 30 Antworten</td>
                </tr>
              </tbody>
            </table>
          </div>
          <ul className="mt-5 text-sm space-y-2 list-disc pl-5">
            <li>
              Die Assistenten sind sich nicht einig: Nr. 2 nennen Gemini und Perplexity je viermal, ChatGPT kein einziges Mal.
              Nr. 7 kennt nur Gemini. Wer nur ChatGPT prüft, sieht einen Teil des Bildes.
            </li>
            <li>
              jameda war in 10 der 30 Antworten eine der Quellen. Was dort und auf Ihrer eigenen Website steht, entscheidet mit,
              ob Ihre Praxis genannt wird. Alle 30 Antworten verweisen auf Quellen im Netz.
            </li>
            <li>
              Bei der Frage nach einer Zweitmeinung nannte ChatGPT im ersten Durchlauf nur Krankenhäuser, im zweiten fünf
              Namen von Privatpraxen, Privatkliniken und Ärzten, keinen Namen doppelt.
            </li>
          </ul>
          <div className="mt-5 rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm leading-relaxed">
            <p className="font-bold">Warum ein einzelner Check nicht reicht</p>
            <p className="mt-1">
              Dieselbe Frage zweimal gestellt, ergibt nicht dieselbe Antwort, wie bei der Zweitmeinung oben. Deshalb messen wir im
              Plan mit 20 Fragen, vier Assistenten und je drei Durchläufen und vergleichen nur Gleiches mit Gleichem.
            </p>
          </div>
          <p className="mt-4 text-xs text-slate-500 leading-relaxed">
            Methode dieses Beispiels: 5 Fragen auf Deutsch, die Stadt in der Frage; ChatGPT, Gemini und Perplexity mit Websuche,
            je 2 Durchläufe, zusammen 30 Antworten; genannt heißt: die Praxis, die Klinik oder eine Ärztin, ein Arzt steht im
            Antworttext, verschiedene Schreibweisen zusammengeführt. Claude war in diesem Beispiel nicht dabei. Eine kleine
            Stichprobe an einem Tag: Sie zeigt, wie die Antworten aussehen, und ist keine feste Rangliste. Die Namen sind
            nummeriert statt genannt.
          </p>
        </section>

        <section className="grid sm:grid-cols-2 gap-5">
          <div className={card}>
            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Ein Monitoring-Tool</p>
            <h2 className="mt-1 text-lg font-extrabold">Zeigt Ihnen, wo Sie fehlen</h2>
            <ul className="mt-3 text-sm space-y-2 list-disc pl-5 text-slate-700">
              <li>Ein Dashboard mit Fragen, die Sie meist selbst eintragen</li>
              <li>Texte, Profile und Einträge schreiben Sie oder Ihre Agentur</li>
              <li>Sie bezahlen für die Messung; ob sich etwas ändert, liegt bei Ihnen</li>
            </ul>
          </div>
          <div className={`${card} border-violet-300`}>
            <p className="text-[11px] font-bold uppercase tracking-wide text-violet-700">ItGrows</p>
            <h2 className="mt-1 text-lg font-extrabold">Misst und macht die Arbeit</h2>
            <ul className="mt-3 text-sm space-y-2 list-disc pl-5 text-slate-700">
              <li>Gemessen wird mit den Fragen Ihrer Patientinnen und Patienten, bei allen vier Assistenten</li>
              <li>Wir schreiben die Artikel und veröffentlichen sie auf Ihrer Domain</li>
              <li>Wir bereiten Ihre Profile auf den Seiten vor, die KI zitiert</li>
              <li>Alle zwei Wochen neu gemessen, und der nächste Schritt dort, wo Sie fehlen</li>
            </ul>
          </div>
        </section>

        <section className={card}>
          <h2 className="text-lg font-extrabold">Für Arztpraxen geschrieben</h2>
          <ul className="mt-3 text-sm space-y-2 list-disc pl-5 text-slate-700">
            <li>In WordPress kommt jeder Artikel als Entwurf: Online geht er erst, wenn Sie ihn freigeben.</li>
            <li>Nach Heilmittelwerbegesetz: ohne Heilversprechen und ohne Vorher-Nachher-Bilder; Studien mit Autor, Jahr und Zeitschrift.</li>
            <li>Ihre Praxis steht als Kontaktzeile im Artikel, nicht als Werbetext.</li>
          </ul>
        </section>

        <section className={card} id="plan">
          <h2 className="text-xl sm:text-2xl font-extrabold">Was der Sprint enthält</h2>
          <p className="mt-2 text-3xl font-extrabold">
            {p.audit}
            <span className="text-base font-semibold text-slate-500"> · {lad.auditTitle}</span>
          </p>
          <p className="mt-1 text-sm text-slate-600">{lad.oneTime}. {lad.auditCredit(p.sprintLeft)}</p>
          <p className="mt-1 text-sm text-slate-600">
            {lad.sprintTitle}: {p.sprint} ({lad.sprintPay(p.sprintHalf)}) · {lad.supportTitle}: {p.support}
            {lad.perMonth}
          </p>
          <ul className="mt-4 text-sm space-y-2 list-disc pl-5">
            {lad.sprintPoints.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
          <p className="mt-4 text-sm font-semibold">{g.line}</p>
          <p className="mt-3 text-xs text-slate-500">{plan.notIncluded}</p>
        </section>

        <section className="rounded-2xl bg-[#1b1916] text-white p-6 sm:p-8" id="kontakt">
          <h2 className="text-xl sm:text-2xl font-extrabold">Zwei Wege, Sie entscheiden</h2>
          <div className="mt-4 grid sm:grid-cols-2 gap-4">
            <div className="rounded-xl bg-white/5 border border-white/15 p-4">
              <p className="font-bold">30 Minuten</p>
              <p className="mt-1 text-sm text-white/75">Wir zeigen Ihnen, wen die KI in Ihrer Stadt statt Ihrer Praxis nennt, und was wir als Erstes tun würden.</p>
              <a href={call} className={`${btnLight} mt-3`}>
                Termin wählen
              </a>
            </div>
            <div className="rounded-xl bg-white/5 border border-white/15 p-4">
              <p className="font-bold">START</p>
              <p className="mt-1 text-sm text-white/75">Antworten Sie mit START. Sie bekommen die Rechnung und den Startplan, die Einrichtung beginnt.</p>
              <a href={START} className={`${btnLight} mt-3`}>
                START senden
              </a>
            </div>
          </div>
          <p className="mt-5 text-sm text-white/75">
            Lieber erst selbst sehen?{" "}
            <a href={report} className="underline text-white">
              Der Check für Ihre Website
            </a>{" "}
            zeigt in etwa 30 Sekunden, ob ChatGPT und Perplexity Ihre Praxis nennen und wen stattdessen.
          </p>
        </section>

        <p className="text-center">
          <a href={report} className={btnDark}>
            Prüfen, ob ChatGPT meine Praxis nennt
          </a>
        </p>
      </main>
    </ToolShell>
  )
}
