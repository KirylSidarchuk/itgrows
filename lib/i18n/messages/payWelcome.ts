import { defineMessages } from "../messages"

// What a buyer who pays through a fixed payment link (/pay/<plan>, app/pay/[plan]/route.ts) is told about
// what happens next: the website field and the line under the pay button on Stripe Checkout, the page
// Stripe sends them back to (app/business/welcome/page.tsx) and the email the webhook sends them
// (lib/geo-direct.ts). 07.12.2026, Kiryl: «на сайте непонятно что будет после оплаты».
// Only what the code does (lib/geo-direct.ts: the account under the email they paid with, sign-in by a
// code, the plan on, "What we need from you to start" from app/api/geo/launch/_mail.ts) and the site's own
// wording for the plan (pricingPlans.ts planPoints, the cabinet's plan page). No timeframe for being
// named, no "nothing is published without your approval" (the article goes live on its date if the
// client does nothing). Stripe limits: the field label at most 50 characters, the note at most 1,200.

const en = {
  websiteLabel: "Your website (e.g. yourpractice.com)",
  checkoutNote:
    "After payment, your ItGrows account opens under this email: you sign in with a one-time code, no password. Then one email tells you what we need from you, about 15 minutes of your time. Payment goes to Magiscan Inc., the company that runs ItGrows.",

  title: "Payment received. Thank you!",
  activeLead: (site: string) => `Your ItGrows plan for ${site} is on.`,
  pendingLead: (site: string) => `We're switching on your ItGrows plan for ${site}. This takes a minute.`,
  manualLead: (site: string) => `Kiryl, the founder, will email you within one business day to finish setting up ${site}.`,
  account: (email: string) => `Your account: ${email}. Sign in with this address and we email you a one-time code, no password.`,
  open: "Open my account →",
  nextHead: "What happens next",
  steps: [
    "One email with what we need from you, about 15 minutes of your time.",
    "In the first two weeks we check your site the way AI assistants see it, fix what blocks them or give your developer the exact lines, and connect publishing to your site. All of it goes into the launch report in your account.",
    "You see every article 2 days before it goes live, and can edit or stop it.",
    "Every two weeks we put your customers' questions to all four assistants again and compare with day 0.",
  ],
  call: "Want to go through it together? Book a 30-minute kickoff call with Kiryl, the founder →",
  pageQuestions: "Questions? Write to ceo@itgrows.ai, we answer within a day.",
  charge: "Payment goes to Magiscan Inc., the company that runs ItGrows.",
  notPaidTitle: "Your payment hasn't gone through yet",
  notPaidLead: "Nothing was charged. You can try again from our pricing.",
  backToPricing: "Back to pricing →",
  unknownLead: "If you have just paid, check your email: we have sent you the next steps.",
  continueTitle: "Continue to payment",
  continueButton: "Go to secure payment (Stripe) →",
  checkoutNotePro: "After payment, Kiryl, the founder, emails you within one business day to set up your account and the kickoff call. Payment goes to Magiscan Inc., the company that runs ItGrows.",
  processingTitle: "Thank you! Your payment is being processed",
  processingLead: "Your bank is still confirming it. As soon as it clears, we switch on your plan and email you the next steps.",
  yourSite: "your site",

  emailSubject: "Payment received: what happens next",
  emailHi: (name: string) => (name ? `Hi ${name},` : "Hi,"),
  emailThanks: (site: string) => `Thank you, we've received your payment for the ItGrows plan for ${site}.`,
  emailQuestions: "Questions? Just reply to this email.",
}

export default defineMessages(en, {
  de: {
    websiteLabel: "Ihre Website (z. B. ihrepraxis.de)",
    checkoutNote:
      "Nach der Zahlung wird Ihr ItGrows-Konto unter dieser E-Mail-Adresse eröffnet: Sie melden sich mit einem Einmalcode an, ohne Passwort. Danach sagt Ihnen eine E-Mail, was wir von Ihnen brauchen, etwa 15 Minuten Ihrer Zeit. Die Zahlung geht an Magiscan Inc., das Unternehmen hinter ItGrows.",

    title: "Zahlung erhalten. Vielen Dank!",
    activeLead: (site: string) => `Ihr ItGrows-Plan für ${site} ist aktiv.`,
    pendingLead: (site: string) => `Wir schalten Ihren ItGrows-Plan für ${site} frei. Das dauert eine Minute.`,
    manualLead: (site: string) => `Kiryl, der Gründer, meldet sich innerhalb eines Werktags per E-Mail, um die Einrichtung von ${site} abzuschließen.`,
    account: (email: string) => `Ihr Konto: ${email}. Melden Sie sich mit dieser Adresse an, wir senden Ihnen einen Einmalcode, kein Passwort.`,
    open: "Mein Konto öffnen →",
    nextHead: "So geht es weiter",
    steps: [
      "Eine E-Mail mit allem, was wir von Ihnen brauchen, etwa 15 Minuten Ihrer Zeit.",
      "In den ersten zwei Wochen prüfen wir Ihre Website so, wie KI-Assistenten sie sehen, beheben, was sie blockiert, oder geben Ihrem Entwickler die genauen Zeilen, und verbinden die Veröffentlichung mit Ihrer Website. Alles steht im Startbericht in Ihrem Konto.",
      "Sie sehen jeden Artikel 2 Tage, bevor er online geht, und können ihn bearbeiten oder stoppen.",
      "Alle zwei Wochen stellen wir allen vier Assistenten erneut die Fragen Ihrer Kunden und vergleichen mit Tag 0.",
    ],
    call: "Lieber gemeinsam durchgehen? Buchen Sie ein 30-minütiges Startgespräch mit Kiryl, dem Gründer →",
    pageQuestions: "Fragen? Schreiben Sie an ceo@itgrows.ai, wir antworten innerhalb eines Tages.",
    charge: "Die Zahlung geht an Magiscan Inc., das Unternehmen hinter ItGrows.",
    notPaidTitle: "Ihre Zahlung ist noch nicht durchgegangen",
    notPaidLead: "Es wurde nichts abgebucht. Sie können es über unsere Preise erneut versuchen.",
    backToPricing: "Zurück zu den Preisen →",
    unknownLead: "Wenn Sie gerade bezahlt haben, sehen Sie in Ihre E-Mails: Wir haben Ihnen die nächsten Schritte geschickt.",
    continueTitle: "Weiter zur Zahlung",
    continueButton: "Zur sicheren Zahlung (Stripe) →",
    checkoutNotePro: "Nach der Zahlung meldet sich Kiryl, der Gründer, innerhalb eines Werktags per E-Mail, um Ihr Konto und das Startgespräch einzurichten. Die Zahlung geht an Magiscan Inc., das Unternehmen hinter ItGrows.",
    processingTitle: "Vielen Dank! Ihre Zahlung wird bearbeitet",
    processingLead: "Ihre Bank bestätigt sie noch. Sobald sie eingegangen ist, schalten wir Ihren Plan frei und senden Ihnen die nächsten Schritte per E-Mail.",
    yourSite: "Ihre Website",

    emailSubject: "Zahlung erhalten: So geht es weiter",
    emailHi: (name: string) => (name ? `Guten Tag ${name},` : "Guten Tag,"),
    emailThanks: (site: string) => `vielen Dank, wir haben Ihre Zahlung für den ItGrows-Plan für ${site} erhalten.`,
    emailQuestions: "Fragen? Antworten Sie einfach auf diese E-Mail.",
  },
  fr: {
    websiteLabel: "Votre site web (ex. votrecabinet.fr)",
    checkoutNote:
      "Après le paiement, votre compte ItGrows s'ouvre sous cette adresse e-mail : vous vous connectez avec un code à usage unique, sans mot de passe. Ensuite, un e-mail vous indique ce dont nous avons besoin de votre part, environ 15 minutes de votre temps. Le paiement est encaissé par Magiscan Inc., la société qui exploite ItGrows.",

    title: "Paiement reçu. Merci !",
    activeLead: (site: string) => `Votre plan ItGrows pour ${site} est actif.`,
    pendingLead: (site: string) => `Nous activons votre plan ItGrows pour ${site}. Cela prend une minute.`,
    manualLead: (site: string) => `Kiryl, le fondateur, vous écrira sous un jour ouvré pour finaliser la mise en place de ${site}.`,
    account: (email: string) => `Votre compte : ${email}. Connectez-vous avec cette adresse, nous vous envoyons un code à usage unique, sans mot de passe.`,
    open: "Ouvrir mon compte →",
    nextHead: "La suite",
    steps: [
      "Un e-mail avec ce dont nous avons besoin de votre part, environ 15 minutes de votre temps.",
      "Les deux premières semaines, nous vérifions votre site tel que le voient les assistants IA, corrigeons ce qui les bloque ou donnons à votre développeur les lignes exactes, et connectons la publication à votre site. Tout figure dans le rapport de lancement de votre compte.",
      "Vous voyez chaque article 2 jours avant sa mise en ligne et pouvez le modifier ou l'arrêter.",
      "Toutes les deux semaines, nous reposons les questions de vos clients aux quatre assistants et comparons avec le jour 0.",
    ],
    call: "Envie d'en parler ensemble ? Réservez un appel de lancement de 30 minutes avec Kiryl, le fondateur →",
    pageQuestions: "Des questions ? Écrivez à ceo@itgrows.ai, nous répondons sous un jour.",
    charge: "Le paiement est encaissé par Magiscan Inc., la société qui exploite ItGrows.",
    notPaidTitle: "Votre paiement n'a pas encore abouti",
    notPaidLead: "Rien n'a été débité. Vous pouvez réessayer depuis nos tarifs.",
    backToPricing: "Retour aux tarifs →",
    unknownLead: "Si vous venez de payer, regardez vos e-mails : nous vous avons envoyé la suite.",
    continueTitle: "Continuer vers le paiement",
    continueButton: "Aller au paiement sécurisé (Stripe) →",
    checkoutNotePro: "Après le paiement, Kiryl, le fondateur, vous écrit sous un jour ouvré pour créer votre compte et fixer l'appel de lancement. Le paiement est encaissé par Magiscan Inc., la société qui exploite ItGrows.",
    processingTitle: "Merci ! Votre paiement est en cours de traitement",
    processingLead: "Votre banque le confirme encore. Dès qu'il est validé, nous activons votre plan et vous envoyons la suite par e-mail.",
    yourSite: "votre site",

    emailSubject: "Paiement reçu : la suite",
    emailHi: (name: string) => (name ? `Bonjour ${name},` : "Bonjour,"),
    emailThanks: (site: string) => `Merci, nous avons bien reçu votre paiement pour le plan ItGrows de ${site}.`,
    emailQuestions: "Des questions ? Répondez simplement à cet e-mail.",
  },
  es: {
    websiteLabel: "Su sitio web (p. ej. suclinica.com)",
    checkoutNote:
      "Tras el pago, su cuenta de ItGrows se abre con este correo: entra con un código de un solo uso, sin contraseña. Después, un correo le indica lo que necesitamos de usted, unos 15 minutos de su tiempo. El pago lo recibe Magiscan Inc., la empresa que gestiona ItGrows.",

    title: "Pago recibido. ¡Gracias!",
    activeLead: (site: string) => `Su plan de ItGrows para ${site} está activo.`,
    pendingLead: (site: string) => `Estamos activando su plan de ItGrows para ${site}. Tarda un minuto.`,
    manualLead: (site: string) => `Kiryl, el fundador, le escribirá en un día laborable para terminar de configurar ${site}.`,
    account: (email: string) => `Su cuenta: ${email}. Entre con esta dirección y le enviamos un código de un solo uso, sin contraseña.`,
    open: "Abrir mi cuenta →",
    nextHead: "Qué pasa ahora",
    steps: [
      "Un correo con lo que necesitamos de usted, unos 15 minutos de su tiempo.",
      "En las dos primeras semanas revisamos su web tal como la ven los asistentes de IA, corregimos lo que los bloquea o damos a su desarrollador las líneas exactas, y conectamos la publicación con su web. Todo queda en el informe de lanzamiento de su cuenta.",
      "Ve cada artículo 2 días antes de que se publique y puede editarlo o detenerlo.",
      "Cada dos semanas volvemos a hacer las preguntas de sus clientes a los cuatro asistentes y comparamos con el día 0.",
    ],
    call: "¿Prefiere verlo juntos? Reserve una llamada de inicio de 30 minutos con Kiryl, el fundador →",
    pageQuestions: "¿Preguntas? Escriba a ceo@itgrows.ai, respondemos en un día.",
    charge: "El pago lo recibe Magiscan Inc., la empresa que gestiona ItGrows.",
    notPaidTitle: "Su pago aún no se ha completado",
    notPaidLead: "No se ha cobrado nada. Puede intentarlo de nuevo desde nuestros precios.",
    backToPricing: "Volver a los precios →",
    unknownLead: "Si acaba de pagar, revise su correo: le hemos enviado los siguientes pasos.",
    continueTitle: "Continuar al pago",
    continueButton: "Ir al pago seguro (Stripe) →",
    checkoutNotePro: "Tras el pago, Kiryl, el fundador, le escribe en un día laborable para crear su cuenta y fijar la llamada de inicio. El pago lo recibe Magiscan Inc., la empresa que gestiona ItGrows.",
    processingTitle: "¡Gracias! Su pago se está procesando",
    processingLead: "Su banco aún lo está confirmando. En cuanto se confirme, activamos su plan y le enviamos los siguientes pasos por correo.",
    yourSite: "su web",

    emailSubject: "Pago recibido: qué pasa ahora",
    emailHi: (name: string) => (name ? `Hola, ${name}:` : "Hola:"),
    emailThanks: (site: string) => `Gracias, hemos recibido su pago del plan de ItGrows para ${site}.`,
    emailQuestions: "¿Preguntas? Responda a este correo.",
  },
  ru: {
    websiteLabel: "Ваш сайт (например, vashaklinika.ru)",
    checkoutNote:
      "После оплаты ваш аккаунт ItGrows откроется на эту почту: вход по одноразовому коду, без пароля. Затем придёт одно письмо с тем, что нам нужно от вас, это около 15 минут вашего времени. Платёж получает Magiscan Inc., компания, которая управляет ItGrows.",

    title: "Оплата получена. Спасибо!",
    activeLead: (site: string) => `Ваш план ItGrows для ${site} включён.`,
    pendingLead: (site: string) => `Включаем ваш план ItGrows для ${site}. Это займёт минуту.`,
    manualLead: (site: string) => `Кирилл, основатель, напишет вам в течение рабочего дня, чтобы закончить подключение ${site}.`,
    account: (email: string) => `Ваш аккаунт: ${email}. Входите с этим адресом, мы пришлём одноразовый код, пароль не нужен.`,
    open: "Открыть аккаунт →",
    nextHead: "Что дальше",
    steps: [
      "Одно письмо с тем, что нам нужно от вас, это около 15 минут вашего времени.",
      "В первые две недели мы проверяем сайт так, как его видят ИИ-ассистенты, исправляем то, что им мешает, или даём вашему разработчику точные строки, и подключаем публикацию к вашему сайту. Всё это есть в отчёте запуска в аккаунте.",
      "Каждую статью вы видите за 2 дня до публикации и можете поправить или остановить.",
      "Каждые две недели мы снова задаём вопросы ваших клиентов всем четырём ассистентам и сравниваем с днём 0.",
    ],
    call: "Хотите пройти всё вместе? Запишитесь на 30-минутный стартовый звонок с Кириллом, основателем →",
    pageQuestions: "Вопросы? Пишите на ceo@itgrows.ai, отвечаем в течение дня.",
    charge: "Платёж получает Magiscan Inc., компания, которая управляет ItGrows.",
    notPaidTitle: "Оплата ещё не прошла",
    notPaidLead: "Деньги не списаны. Попробовать снова можно из раздела цен.",
    backToPricing: "К ценам →",
    unknownLead: "Если вы только что оплатили, проверьте почту, мы прислали следующие шаги.",
    continueTitle: "Переход к оплате",
    continueButton: "Перейти к безопасной оплате (Stripe) →",
    checkoutNotePro: "После оплаты Кирилл, основатель, напишет вам в течение рабочего дня, чтобы создать аккаунт и договориться о стартовом звонке. Платёж получает Magiscan Inc., компания, которая управляет ItGrows.",
    processingTitle: "Спасибо! Оплата обрабатывается",
    processingLead: "Банк ещё подтверждает платёж. Как только он пройдёт, мы включим план и пришлём следующие шаги на почту.",
    yourSite: "ваш сайт",

    emailSubject: "Оплата получена: что дальше",
    emailHi: (name: string) => (name ? `Здравствуйте, ${name}!` : "Здравствуйте!"),
    emailThanks: (site: string) => `Спасибо, мы получили вашу оплату плана ItGrows для ${site}.`,
    emailQuestions: "Вопросы? Просто ответьте на это письмо.",
  },
})
