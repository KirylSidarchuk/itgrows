import { defineMessages } from "../messages"

// Owner's decisions 30 Oct 2026: the one guarantee the site makes. Wherever `line` is shown it keeps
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
  line: "In 90 days, AI assistants will name you more often than on the day we start. If not, we keep working and you pay nothing until they do.*",
  footnote: "* 90-day guarantee: counted on your day-0 questions, 4 assistants, 3 asks each — the average of the last two measurements before day 90 against day 0. If it is not higher, we keep working at no extra cost until it is. Conditions: <link>Terms</link>.",
}

export default defineMessages(en, {
  de: {
    label: "90-Tage-Garantie",
    line: "In 90 Tagen nennen KI-Assistenten Sie öfter als an dem Tag, an dem wir starten. Sonst arbeiten wir weiter, und Sie zahlen nichts, bis es so ist.*",
    footnote: "* 90-Tage-Garantie: gezählt mit Ihren Fragen von Tag 0, 4 Assistenten, je 3 Durchläufe — der Durchschnitt der letzten zwei Messungen vor Tag 90 gegenüber Tag 0. Liegt er nicht höher, arbeiten wir ohne Aufpreis weiter, bis er es tut. Bedingungen: <link>Nutzungsbedingungen (auf Englisch)</link>.",
  },
  fr: {
    label: "Garantie 90 jours",
    line: "Dans 90 jours, les assistants IA vous mentionneront plus souvent que le jour où nous commençons. Sinon, nous continuons et vous ne payez rien jusqu’à ce que ce soit le cas.*",
    footnote: "* Garantie 90 jours : comptée sur vos questions du jour 0, 4 assistants, 3 passages chacune — la moyenne des deux dernières mesures avant le jour 90 face au jour 0. Si elle n’est pas plus haute, nous continuons sans frais supplémentaires jusqu’à ce qu’elle le soit. Détails : <link>conditions d’utilisation (en anglais)</link>.",
  },
  es: {
    label: "Garantía de 90 días",
    line: "En 90 días, los asistentes de IA le mencionarán más veces que el día en que empezamos. Si no, seguimos trabajando y usted no paga nada hasta conseguirlo.*",
    footnote: "* Garantía de 90 días: contada con sus preguntas del día 0, 4 asistentes, 3 repeticiones cada una — la media de las dos últimas mediciones antes del día 90 frente al día 0. Si no es mayor, seguimos trabajando sin coste adicional hasta que lo sea. Condiciones: <link>Términos (en inglés)</link>.",
  },
  ru: {
    label: "Гарантия 90 дней",
    line: "Через 90 дней ИИ-ассистенты будут называть вас чаще, чем в день, когда мы начали. Если нет, мы продолжаем работать, а вы ничего не платите, пока не станет чаще.*",
    footnote: "* Гарантия 90 дней: считаем по вопросам дня 0, 4 ассистента, по 3 захода — среднее двух последних замеров до 90-го дня против дня 0. Если оно не выше, работаем без доплаты, пока не станет выше. Условия: <link>Terms of Service (на английском)</link>.",
  },
})
