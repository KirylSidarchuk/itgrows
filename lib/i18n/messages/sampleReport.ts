import { defineMessages } from "../messages"
import { plural } from "../format"

// app/business/sample-report/SampleReport.tsx (drawn on the server, then live in the browser): the
// frame around the sample report — its header, the price line, the "not available" state and the
// closing block. The report's own cards (ReportSections, YourPlan) come from app/business/dashboard
// and are translated with the cabinet.
// The domain and the date come in as arguments. The report is free once an account is created
// (since 27 Oct 2026), so the price line names no price.
// `honesty` keeps its key name; since 30 Oct 2026 (owner's decision) it sells the report and the work
// instead of the old "no one can promise" line.

const en = {
  // <PriceLine>, in the closing block (once: it used to repeat under the header)
  priceLine: "The quick check takes about 30 seconds: one answer shows right away, all five once you create an account. With the account we also build this report for your site, all of it: the full report is included with an account.",

  badge: "Sample report",
  h1: (domain: string) => `A real report: ${domain}`,
  intro: "An app-store-optimisation agency (our own company). This is what the AI Visibility Audit shows: every question asked 3 times, who is named instead, why, and the 90-day plan. The report included with an account shows the answers and who is named instead.",
  checked: (date: string, questions: number, assistants: number, asks: number) =>
    `Checked ${date} · ${questions} questions × ${assistants} assistants, ${asks === 1 ? "each asked once" : `${asks} asks each`}`,
  checkMySite: "Check my site",

  unavailable: "The sample report isn't available right now.",
  unavailableHint: "Try again in a few minutes, or run the quick check on your own site.",

  sameTitle: "Get this report for your site",
  honesty: "Every business named in your place, the sites the assistants quote, and the audit's 90-day plan. Then, in the sprint, we do the work.",
}

export default defineMessages(en, {
  de: {
    priceLine: "Der Schnellcheck dauert etwa 30 Sekunden: Eine Antwort sehen Sie sofort, alle fünf, sobald Sie ein Konto anlegen. Mit dem Konto erstellen wir außerdem diesen Bericht für Ihre Website, vollständig: Der vollständige Bericht ist mit einem Konto inklusive.",

    badge: "Beispielbericht",
    h1: (domain) => `Ein echter Bericht: ${domain}`,
    intro: "Eine Agentur für App-Store-Optimierung (unser eigenes Unternehmen). So sieht das Audit der KI-Sichtbarkeit aus: jede Frage dreimal gestellt, wer statt Ihnen genannt wird, warum, und der 90-Tage-Plan. Der Bericht mit einem Konto zeigt die Antworten und wer statt Ihnen genannt wird.",
    checked: (date, questions, assistants, asks) =>
      `Geprüft am ${date} · ${questions} ${plural("de", questions, { one: "Frage", other: "Fragen" })} × ${assistants} ${plural("de", assistants, { one: "Assistent", other: "Assistenten" })}, je ${asks} ${plural("de", asks, { one: "Durchlauf", other: "Durchläufe" })}`,
    checkMySite: "Website prüfen",

    unavailable: "Der Beispielbericht ist gerade nicht verfügbar.",
    unavailableHint: "Versuchen Sie es in ein paar Minuten erneut, oder machen Sie den Schnellcheck für Ihre eigene Website.",

    sameTitle: "Holen Sie sich diesen Bericht für Ihre Website",
    honesty: "Jedes Unternehmen, das an Ihrer Stelle genannt wird, die Websites, die die Assistenten zitieren, und der 90-Tage-Plan des Audits. Im Sprint machen wir dann die Arbeit.",
  },

  fr: {
    priceLine: "La vérification rapide prend environ 30 secondes : une réponse s’affiche tout de suite, les cinq dès que vous créez un compte. Avec ce compte, nous établissons aussi ce rapport pour votre site, en entier : le rapport complet est inclus avec un compte.",

    badge: "Exemple de rapport",
    h1: (domain) => `Un vrai rapport : ${domain}`,
    intro: "Une agence d’optimisation pour les stores d’applications (notre propre entreprise). Voici ce que montre l’audit de visibilité IA : chaque question posée 3 fois, qui est cité à votre place, pourquoi, et le plan sur 90 jours. Le rapport inclus avec un compte montre les réponses et qui est cité à votre place.",
    checked: (date, questions, assistants, asks) =>
      `Vérifié le ${date} · ${questions} ${plural("fr", questions, { one: "question", other: "questions" })} × ${assistants} ${plural("fr", assistants, { one: "assistant", other: "assistants" })}, ${asks} ${plural("fr", asks, { one: "requête", other: "requêtes" })} par question`,
    checkMySite: "Vérifier mon site",

    unavailable: "L’exemple de rapport n’est pas disponible pour le moment.",
    unavailableHint: "Réessayez dans quelques minutes, ou lancez la vérification rapide sur votre propre site.",

    sameTitle: "Obtenez ce rapport pour votre site",
    honesty: "Chaque entreprise citée à votre place, les sites que citent les assistants, et le plan sur 90 jours de l’audit. Puis, pendant le sprint, nous faisons le travail.",
  },

  es: {
    priceLine: "La comprobación rápida tarda unos 30 segundos: una respuesta se ve al momento y las cinco, en cuanto cree una cuenta. Con esa cuenta elaboramos también este informe para su sitio, completo: el informe completo está incluido con una cuenta.",

    badge: "Informe de ejemplo",
    h1: (domain) => `Un informe real: ${domain}`,
    intro: "Una agencia de optimización para tiendas de aplicaciones (nuestra propia empresa). Esto es lo que muestra la auditoría de visibilidad en IA: cada pregunta hecha 3 veces, a quién mencionan en su lugar, por qué, y el plan de 90 días. El informe incluido con una cuenta muestra las respuestas y a quién mencionan en su lugar.",
    checked: (date, questions, assistants, asks) =>
      `Comprobado el ${date} · ${questions} ${plural("es", questions, { one: "pregunta", other: "preguntas" })} × ${assistants} ${plural("es", assistants, { one: "asistente", other: "asistentes" })}, ${asks} ${plural("es", asks, { one: "consulta", other: "consultas" })} por pregunta`,
    checkMySite: "Comprobar mi sitio",

    unavailable: "El informe de ejemplo no está disponible en este momento.",
    unavailableHint: "Vuelva a intentarlo en unos minutos o haga la comprobación rápida de su propio sitio.",

    sameTitle: "Consiga este informe para su sitio",
    honesty: "Cada empresa mencionada en su lugar, los sitios que citan los asistentes y el plan de 90 días de la auditoría. Después, en el sprint, hacemos el trabajo.",
  },

  ru: {
    priceLine: "Быстрая проверка занимает около 30 секунд: один ответ виден сразу, все пять — после создания аккаунта. С аккаунтом мы также составим такой отчёт по вашему сайту целиком: полный отчёт входит в аккаунт.",

    badge: "Пример отчёта",
    h1: (domain) => `Настоящий отчёт: ${domain}`,
    intro: "Агентство по оптимизации приложений в магазинах (наша собственная компания). Так выглядит аудит видимости в ИИ: каждый вопрос задан 3 раза, кого называют вместо вас, почему, и план на 90 дней. Отчёт, который входит в аккаунт, показывает ответы и кого называют вместо вас.",
    checked: (date, questions, assistants, asks) =>
      `Проверено ${date} · ${plural("ru", questions, { one: `${questions} вопрос`, few: `${questions} вопроса`, many: `${questions} вопросов`, other: `${questions} вопроса` })} × ${plural("ru", assistants, { one: `${assistants} ассистент`, few: `${assistants} ассистента`, many: `${assistants} ассистентов`, other: `${assistants} ассистента` })}, ${plural("ru", asks, { one: `по ${asks} запросу`, few: `по ${asks} запроса`, many: `по ${asks} запросов`, other: `по ${asks} запроса` })} на каждый`,
    checkMySite: "Проверить мой сайт",

    unavailable: "Пример отчёта сейчас недоступен.",
    unavailableHint: "Попробуйте через несколько минут или запустите быструю проверку своего сайта.",

    sameTitle: "Получите такой отчёт по своему сайту",
    honesty: "Каждая компания, которую называют вместо вас, сайты, которые цитируют ассистенты, и план аудита на 90 дней. Дальше, в спринте, работу делаем мы.",
  },
})
