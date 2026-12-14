import type { Metadata } from "next"
import ToolShell from "../_tools/ToolShell"

// Impressum for the German pages (14 Dec 2026, § 5 DDG, § 18 Abs. 2 MStV). Kiryl gave the representative and his title
// ("Kiryl Sidarchuk, CEO") and chose no Delaware file number. The address is the one on magiscan.app/privacy-policy
// ("919 N Market St Ste 950"). middleware.ts marks the page German (GERMAN_PAGES).

const PATH = "/business/impressum"
const MAIL = "kiryl@itgrows.ai"

export const metadata: Metadata = {
  title: "Impressum | ItGrows",
  description: "Anbieterkennzeichnung von ItGrows.ai: Magiscan Inc., Wilmington, Delaware, USA.",
  alternates: { canonical: PATH },
  robots: { index: false, follow: true },
}

export default function ImpressumPage() {
  return (
    <ToolShell>
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="rounded-2xl bg-white border border-black/10 p-5 sm:p-7 space-y-5 text-sm leading-relaxed">
          <h1 className="text-2xl sm:text-3xl font-extrabold">Impressum</h1>
          <section>
            <h2 className="font-bold">Angaben gemäß § 5 DDG</h2>
            <p className="mt-1">
              Magiscan Inc.
              <br />
              919 North Market Street, Suite 950
              <br />
              Wilmington, DE 19801
              <br />
              USA
            </p>
            <p className="mt-2">Gesellschaft nach dem Recht des Bundesstaates Delaware, USA.</p>
            <p className="mt-2">Vertreten durch: Kiryl Sidarchuk (CEO)</p>
          </section>
          <section>
            <h2 className="font-bold">Kontakt</h2>
            <p className="mt-1">
              E-Mail:{" "}
              <a className="underline" href={`mailto:${MAIL}`}>
                {MAIL}
              </a>
              <br />
              Kontaktformular:{" "}
              <a className="underline" href="/de#apply">
                itgrows.ai/de
              </a>
            </p>
          </section>
          <section>
            <h2 className="font-bold">Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV</h2>
            <p className="mt-1">Kiryl Sidarchuk, Anschrift wie oben</p>
          </section>
          <section>
            <h2 className="font-bold">Datenschutz und Nutzungsbedingungen</h2>
            <p className="mt-1">
              <a className="underline" href="/business/datenschutz">
                Datenschutzerklärung
              </a>
              ;{" "}
              <a className="underline" href="/terms">
                Nutzungsbedingungen
              </a>{" "}
              (auf Englisch).
            </p>
          </section>
        </div>
      </main>
    </ToolShell>
  )
}
