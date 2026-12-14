import type { Metadata } from "next"
import ToolShell from "../_tools/ToolShell"

// Datenschutzerklärung for the German pages (14 Dec 2026, coordinator after the 4a review: an English policy on a
// German page invites an Abmahnung). A short German version of /privacy (effective 10 Nov 2026), plus what is
// different on German pages: there the Google Ads tag loads only after "Akzeptieren" (app/layout.tsx, loadTag).
// If /privacy changes, change this page too. middleware.ts marks it German (GERMAN_PAGES).

const PATH = "/business/datenschutz"
const MAIL = "kiryl@itgrows.ai"

export const metadata: Metadata = {
  title: "Datenschutzerklärung | ItGrows",
  description: "Wie ItGrows.ai personenbezogene Daten verarbeitet: Website-Check, Konto, Cookies und Google Ads, Ihre Rechte nach DSGVO.",
  alternates: { canonical: PATH },
  robots: { index: false, follow: true },
}

const h2 = "text-base font-bold mt-1"

export default function DatenschutzPage() {
  const mail = (
    <a className="underline" href={`mailto:${MAIL}`}>
      {MAIL}
    </a>
  )
  return (
    <ToolShell>
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="rounded-2xl bg-white border border-black/10 p-5 sm:p-7 space-y-5 text-sm leading-relaxed">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold">Datenschutzerklärung</h1>
            <p className="mt-1 text-slate-500">Stand: 14. Dezember 2026</p>
          </div>

          <section>
            <h2 className={h2}>1. Verantwortlicher</h2>
            <p className="mt-1">
              Magiscan Inc., 919 North Market Street, Suite 950, Wilmington, DE 19801, USA, vertreten durch Kiryl Sidarchuk (CEO).
              E-Mail: {mail}. Magiscan Inc. betreibt ItGrows.ai und ist Verantwortlicher im Sinne der DSGVO für die hier
              beschriebenen Daten.
            </p>
          </section>

          <section>
            <h2 className={h2}>2. Welche Daten wir verarbeiten und warum</h2>
            <ul className="mt-1 list-disc pl-5 space-y-2">
              <li>
                <strong>Website-Check.</strong> Die Adresse der Website, die Sie eingeben, die öffentlichen Seiten dieser Website,
                die wir abrufen, und Ihre IP-Adresse. Die IP-Adresse nutzen wir, um die Zahl der Checks pro Besucher zu begrenzen
                und Missbrauch zu verhindern; sie wird nach 90 Tagen gelöscht. Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO
                (berechtigtes Interesse, Ihnen das angefragte Ergebnis zu liefern und den Dienst zu schützen).
              </li>
              <li>
                <strong>Konto und Leistungen.</strong> E-Mail-Adresse, Name, Anmeldeart, Ihr Plan, die Antworten der KI-Assistenten
                zu Ihrer Website, die Artikel, die wir für Sie schreiben, und die Zugänge, die Sie uns zum Veröffentlichen geben.
                Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO (Vertrag).
              </li>
              <li>
                <strong>Zahlungen.</strong> Die Zahlung wickelt Stripe ab; Ihre Kartennummer sehen wir nie. Wir erhalten Status,
                Plan, Beträge und Rechnungen. Rechtsgrundlage: Art. 6 Abs. 1 lit. b und c DSGVO (Vertrag, Aufbewahrungspflichten).
              </li>
              <li>
                <strong>Nachrichten an uns.</strong> Was Sie in ein Kontaktformular eingeben oder uns per E-Mail schreiben, um Ihnen
                zu antworten; 24 Monate gespeichert. Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO.
              </li>
              <li>
                <strong>Termin buchen.</strong> Der Link „30 Minuten sprechen“ führt zu Calendly. Dort geben Sie Ihre Angaben
                direkt bei Calendly ein; es gilt die Datenschutzerklärung von Calendly.
              </li>
              <li>
                <strong>Eigene Nutzungsanalyse.</strong> Welche Seiten aufgerufen und welche Schaltflächen geklickt werden, die
                verweisende Website (nur der Host), Kampagnen-Parameter im Link (z. B. utm), der Browser. Für die Zählung
                eindeutiger Besucher ein täglich wechselnder Hashwert aus IP-Adresse und Browser, nicht die IP-Adresse selbst,
                90 Tage gespeichert. Ohne Cookies; Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO. Eine zufällige Kennung im Browser
                und die Klick-ID einer Anzeige (gclid) speichern wir nur nach Ihrer Einwilligung.
              </li>
            </ul>
            <p className="mt-2">Wir verkaufen Ihre personenbezogenen Daten nicht.</p>
          </section>

          <section id="cookies">
            <h2 className={h2}>3. Cookies, Google Ads und Analyse-Tools</h2>
            <p className="mt-1">
              Notwendig und immer aktiv: das Anmelde-Cookie und der Eintrag <code>cookie_consent</code>, der Ihre Auswahl im
              Cookie-Banner speichert (§ 25 Abs. 2 TDDDG).
            </p>
            <p className="mt-2">
              Nur mit Ihrer Einwilligung (Art. 6 Abs. 1 lit. a DSGVO, § 25 Abs. 1 TDDDG), die Sie im Banner mit
              „Akzeptieren“ geben:
            </p>
            <ul className="mt-1 list-disc pl-5 space-y-1">
              <li>
                <strong>Google Ads</strong> (Google Ireland Limited / Google LLC): misst, ob Besucher aus unseren Anzeigen einen
                Check starten, einen Termin wählen oder sich registrieren. Auf unseren deutschsprachigen Seiten wird das Google-Tag
                erst nach „Akzeptieren“ geladen; vorher und nach „Ablehnen“ wird keine Verbindung zu Google aufgebaut. Google setzt
                eigene Cookies.
              </li>
              <li>
                <strong>Meta Pixel</strong> (Meta Platforms Ireland): Messung unserer Facebook- und Instagram-Anzeigen.
              </li>
              <li>
                <strong>Contentsquare</strong> und <strong>Microsoft Clarity</strong>: wie Seiten genutzt werden, Klicks und
                Scrollen, auch Aufzeichnungen eines Besuchs.
              </li>
              <li>
                <strong>Vercel Analytics</strong>: Seitenaufrufe, verweisende Websites, Gerätetypen.
              </li>
            </ul>
            <p className="mt-2">
              Ihre Einwilligung können Sie jederzeit mit Wirkung für die Zukunft widerrufen: über{" "}
              <a className="underline" href="#cookie-settings" data-cookie-settings>
                Cookie-Einstellungen
              </a>{" "}
              oder indem Sie Cookies in Ihrem Browser löschen.
            </p>
          </section>

          <section>
            <h2 className={h2}>4. Empfänger</h2>
            <p className="mt-1">
              Wir geben Daten nur an Dienstleister weiter, die uns beim Betrieb helfen, und nur dafür: Stripe (Zahlungen),
              Resend (E-Mails), Vercel (Hosting der Website), Google Cloud (Datenbank und Server), Anthropic, OpenAI, Google
              Gemini und Perplexity (Antworten der KI-Assistenten auf die Kundenfragen zu Ihrer Website, Recherche und
              Artikel), Google Ads, Meta, Contentsquare und Microsoft (siehe Abschnitt 3), Telegram (interne Benachrichtigungen
              unseres Teams über Anmeldungen, Zahlungen und Nachrichten). Außerdem, wenn das Gesetz es verlangt.
            </p>
          </section>

          <section>
            <h2 className={h2}>5. Übermittlung in die USA</h2>
            <p className="mt-1">
              Magiscan Inc. ist ein US-Unternehmen; Ihre Daten werden in den USA verarbeitet, ebenso bei den meisten der
              genannten Dienstleister. Soweit erforderlich, stützen wir die Übermittlung auf die Standardvertragsklauseln der
              EU-Kommission, die unsere Dienstleister anbieten.
            </p>
          </section>

          <section>
            <h2 className={h2}>6. Speicherdauer</h2>
            <p className="mt-1">
              Kontodaten, solange das Konto besteht. IP-Adressen aus Checks und der tägliche Besucher-Hashwert: 90 Tage.
              Nutzungsanalyse und Nachrichten über Kontaktformulare: 24 Monate. Rechnungsdaten: so lange, wie das Steuerrecht es
              verlangt. Die Antworten der KI-Assistenten zu einer Website gehören zur Website und bleiben ohne Bezug zu Ihrem
              Konto gespeichert.
            </p>
          </section>

          <section>
            <h2 className={h2}>7. Ihre Rechte</h2>
            <p className="mt-1">
              Sie haben nach der DSGVO das Recht auf Auskunft (Art. 15), Berichtigung (Art. 16), Löschung (Art. 17),
              Einschränkung der Verarbeitung (Art. 18), Datenübertragbarkeit (Art. 20) und Widerspruch gegen Verarbeitungen auf
              Grundlage berechtigter Interessen (Art. 21). Eine Einwilligung können Sie jederzeit widerrufen (Art. 7 Abs. 3);
              die bis dahin erfolgte Verarbeitung bleibt rechtmäßig. Sie können sich bei einer Datenschutz-Aufsichtsbehörde
              beschweren (Art. 77). Schreiben Sie uns dazu an {mail}; wir antworten innerhalb eines Monats.
            </p>
          </section>

          <section>
            <h2 className={h2}>8. Kontakt</h2>
            <p className="mt-1">
              Fragen zum Datenschutz: {mail}. Die ausführliche Fassung dieser Erklärung, mit allen Cookies und Diensten, finden
              Sie auf Englisch unter{" "}
              <a className="underline" href="/privacy">
                itgrows.ai/privacy
              </a>
              . Anbieterkennzeichnung:{" "}
              <a className="underline" href="/business/impressum">
                Impressum
              </a>
              .
            </p>
          </section>
        </div>
      </main>
    </ToolShell>
  )
}
