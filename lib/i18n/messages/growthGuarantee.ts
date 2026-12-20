import { defineMessages } from "../messages"

// Owner's decisions 30 Oct 2026, moved onto the 90-Day Sprint on 21 Dec 2026 (VOS 204/205: the next 90 days of work at no
// charge, with the client's part done; next to it the ladder's work-and-deadlines guarantee, lib/i18n/messages/ladder.ts).
// The result guarantee the site makes. Wherever `line` is shown it keeps
// its "*" and nothing is put under or next to it. The condition is `footnote`, shown once, at the very
// bottom of the page: the last line of app/_home/SiteFooter.tsx (and of the sample report's frame,
// app/business/_tools/ToolShell.tsx); <link> goes to /terms#growth-guarantee. No other guarantee, number
// or timeframe around it. The qualifier ('until they do') lives only in `footnote`, llms.txt and the
// Terms (the /about paragraph gives the line and the link to the conditions).
// Used by app/page.tsx (the hero and #apply), app/business/PricingPlans.tsx (the plan card) and the two
// footers. The cabinet (plan page, visibility/parts.tsx YourPlan) carries the same line in English, with
// GuaranteeFootnote (visibility/parts.tsx) as the last line of the page. The Terms are English only, so
// the link label in the other languages says so.

// 09.12.2026 copy and design pass (8_copy_design.md): «Growth guarantee» read as business growth; it is the 90-day guarantee.
const en = {
  label: "90-day guarantee",
  line: "If on day 90 of the sprint AI assistants don't name you more often than on day 0, the next 90 days of work are on us.*",
  footnote: "* 90-day guarantee of the 90-Day Sprint: counted on your day-0 questions, 4 assistants, 3 asks each — the average of the last two measurements before day 90 against day 0. If it is not higher and you did what the contract asks of you, we work the next 90 days at no charge. Conditions: <link>Terms</link>.",
}

export default defineMessages(en, {
  de: {
    label: "90-Tage-Garantie",
    line: "Nennen KI-Assistenten Sie an Tag 90 des Sprints nicht öfter als an Tag 0, übernehmen wir die nächsten 90 Tage Arbeit ohne Berechnung.*",
    footnote: "* 90-Tage-Garantie des 90-Tage-Sprints: gezählt mit Ihren Fragen von Tag 0, 4 Assistenten, je 3 Durchläufe — der Durchschnitt der letzten zwei Messungen vor Tag 90 gegenüber Tag 0. Liegt er nicht höher und haben Sie Ihren Teil laut Vertrag erfüllt, arbeiten wir die nächsten 90 Tage ohne Berechnung. Bedingungen: <link>Nutzungsbedingungen (auf Englisch)</link>.",
  },
  fr: {
    label: "Garantie 90 jours",
    line: "Si au jour 90 du sprint les assistants IA ne vous citent pas plus souvent qu’au jour 0, les 90 jours de travail suivants sont pour nous.*",
    footnote: "* Garantie 90 jours du Sprint de 90 jours : comptée sur vos questions du jour 0, 4 assistants, 3 passages chacune — la moyenne des deux dernières mesures avant le jour 90 face au jour 0. Si elle n’est pas plus haute et que vous avez fait votre part prévue au contrat, nous travaillons les 90 jours suivants sans facturer. Détails : <link>conditions d’utilisation (en anglais)</link>.",
  },
  es: {
    label: "Garantía de 90 días",
    line: "Si el día 90 del sprint los asistentes de IA no le nombran más veces que el día 0, los siguientes 90 días de trabajo corren de nuestra cuenta.*",
    footnote: "* Garantía de 90 días del Sprint de 90 días: contada con sus preguntas del día 0, 4 asistentes, 3 repeticiones cada una — la media de las dos últimas mediciones antes del día 90 frente al día 0. Si no es mayor y usted cumplió su parte del contrato, trabajamos los siguientes 90 días sin facturar. Condiciones: <link>Términos (en inglés)</link>.",
  },
  ru: {
    label: "Гарантия 90 дней",
    line: "Если на 90-й день спринта ИИ-ассистенты называют вас не чаще, чем в день 0, следующие 90 дней работы за наш счёт.*",
    footnote: "* Гарантия 90 дней в спринте: считаем по вопросам дня 0, 4 ассистента, по 3 захода — среднее двух последних замеров до 90-го дня против дня 0. Если оно не выше, а вы выполнили свою часть договора, следующие 90 дней работаем без оплаты. Условия: <link>Terms of Service (на английском)</link>.",
  },
})
