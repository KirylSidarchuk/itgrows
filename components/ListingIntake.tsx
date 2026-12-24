import Link from "next/link"
import { INTAKE_EMAIL, SPONSORED_PATH } from "@/lib/listing-intake"

// The intake line under a ranking or comparison (VOS 320, 22 Dec 2026): companies write to us instead of
// looking for an address. Since 25 Dec 2026 (Kiryl: paid only) it invites corrections, not requests to be added. German rankings get it in German; the terms page is English.
const TEXT = {
  en: {
    q: "Is a fact about your company wrong?",
    a: "we check it against your own site and fix it within 48 hours.",
    write: "Write to",
    paid: "Ranked entries are not paid; sponsored listings are shown separately and labelled.",
    terms: "Sponsored placement terms",
  },
  de: {
    q: "Stimmt eine Angabe zu Ihrem Unternehmen nicht?",
    a: "Wir prüfen sie anhand Ihrer eigenen Website und korrigieren sie innerhalb von 48 Stunden.",
    write: "Schreiben Sie an",
    paid: "Platzierungen im Ranking sind nicht bezahlt; gesponserte Einträge stehen getrennt und sind gekennzeichnet.",
    terms: "Bedingungen für gesponserte Einträge (Englisch)",
  },
} as const

export default function ListingIntake({ lang = "en", className = "" }: { lang?: string; className?: string }) {
  const t = lang === "de" ? TEXT.de : TEXT.en
  return (
    <aside
      id="listing-intake"
      className={`rounded-2xl border border-black/10 bg-white px-5 py-4 text-sm leading-relaxed text-slate-700 ${className}`}
    >
      <strong className="text-[#1b1916]">{t.q}</strong> {t.write}{" "}
      <a href={`mailto:${INTAKE_EMAIL}`} className="font-semibold text-violet-700 underline">
        {INTAKE_EMAIL}
      </a>
      {lang === "de" ? ". " : ": "}
      {t.a} {t.paid}{" "}
      <Link href={SPONSORED_PATH} className="text-violet-700 underline">
        {t.terms}
      </Link>
    </aside>
  )
}
