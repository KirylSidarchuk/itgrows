import { defineMessages } from "../messages"
import { ENTITY_ABOUT, ENTITY_ONE_LINER } from "@/lib/entity"

// app/page.tsx ("/", and /de, /fr, /es, /ru): metadata, the page's own sections, the FAQ and the
// human-readable structured data. Paths, the plan's prices and the yearly discount come in as
// arguments (lib/geo-pricing.ts geoPriceLabels: the visitor's price, written the language's way). The
// detailed report is free once an account is created (since 27 Oct 2026).
// Since 30 Oct 2026 the page's headline promise is the growth guarantee (growthGuarantee.ts,
// /terms#growth-guarantee). No other guarantee word, no invented numbers or cases, no client results
// (removed by the owner 30 Oct). The FAQ's only figures are the plan's prices and the sourced ones of
// the "why" block (geoSections.ts why), with their sources.
// Terms used the same way across the GEO pages: report = Bericht / rapport / informe / отчёт; the plan
// (paid) = Plan / abonnement / plan / подписка; our plan for a site = Maßnahmenplan / plan d'action /
// plan de acción / план действий; setup = Einrichtung / mise en place / configuración inicial / настройка;
// quick check = Schnellcheck / vérification rapide / comprobación rápida / быстрая проверка.

type FaqVars = {
  /** The sample report's path in this language. */
  sample: string
  /** The ladder's prices (lib/geo-pricing.ts ladderLabels), since 21 Dec 2026. */
  audit: string
  sprint: string
  sprintHalf: string
  support: string
}
type Faq = { q: string; a: string }[]

const en = {
  metaTitle: "Does AI recommend your business or your competitors? | ItGrows",
  metaDescription:
    "See in 30 seconds whether ChatGPT and Perplexity name you or your competitors. We get you named in ChatGPT, Claude, Gemini and Perplexity answers.",
  ogTitle: "Does AI recommend your business or your competitors?",
  ogDescription: "See in 30 seconds whether ChatGPT and Perplexity name you or your competitors. Then we get you named.",

  // Structured data (JSON-LD)
  orgDescription: ENTITY_ONE_LINER,
  appName: "ItGrows AI visibility check",
  appDescription:
    "A 30-second check of whether ChatGPT and Perplexity name a business when its buyers ask: five buyer questions generated from the site, answered live with web search, with the businesses named instead and the sites cited. One answer shows right away, all five once you create an account.",
  serviceName: "ItGrows — AI visibility (GEO)",
  serviceType: "Generative engine optimisation and content publishing",
  serviceDescription:
    "Gets a business named when its customers ask ChatGPT, Claude, Gemini and Perplexity: answer articles on the business's own domain, crawler and indexing fixes, profiles prepared on the sites the assistants quote, and the customers' questions re-asked to all four assistants every two weeks.",
  offerReport: "Detailed AI visibility report",
  offerAudit: "AI Visibility Audit, one-time",
  offerSprint: "90-Day Sprint, two payments: at the start and on day 45",
  offerSupport: "Support after the sprint, monthly, 3 months minimum",

  // Navigation, in the page's order
  navWhy: "Why now",
  navHow: "How it works",
  navPricing: "Pricing",
  navTools: "Tools",
  navGuides: "Guides",
  navLinkedIn: "LinkedIn & X posts",
  checkMySite: "Check my site",

  // Hero: <g> is the gradient part. The guarantee under it is growthGuarantee.ts.
  // A/B by motive (Kiryl 29.11 «Го, A/B», METHOD 5а п.8): version A 29.11–12.12, then B «ChatGPT is already recommending businesses like yours. See if it names you, or your competitor.»; was «Get named by <g>ChatGPT, Claude, Gemini and Perplexity.</g> Not your competitors.»
  h1: "ChatGPT is already recommending businesses like yours. See if it names <g>you, or your competitor.</g>",
  heroPlain: (month: string, setup: string) =>
    `We get your business named when customers ask ChatGPT, Claude, Gemini and Perplexity: answer articles on your site, technical fixes, and profiles on the sites AI quotes. ${month} a month + ${setup} setup.`,

  // The LinkedIn/X product, one line
  founder: (from: string) =>
    `<b>Founder or expert?</b> ItGrows also drafts your LinkedIn and X posts in your own voice — from ${from}/month, 14-day trial.`,
  founderCta: "LinkedIn & X posts →",
  openCabinet: "Open your cabinet",

  // Pricing section
  talkFirst: "Not sure yet? Book 30 minutes with Kiryl, the founder →",
  liPlans: (personal: string, duo: string, allIn: string) =>
    `LinkedIn & X ghostwriting: Personal ${personal} · Duo ${duo} · All-in ${allIn} — <link>see plans</link>`,

  // Contact (#apply), with the guarantee above the form
  writeTitle: "Ask a person before you start",
  writeLead: "Your site, your field, who's named in your place: ask anything. Kiryl, the founder, replies within a day.",
  // 09.12.2026 rebuild (7_funnel.md): header button, proof line, 3 steps, the 6 questions, the contact block.
  navCheck: "See if ChatGPT recommends me",
  heroProof: "Orthopaedic practice in Bonn: ×21.7 Google AI-answer impressions in 28 days →",
  howKicker: "How we get you named",
  howH2: "Three steps. We do all of them.",
  howSteps: [
    { t: "Find who's named instead of you.", d: "We ask your buyers' 20 questions to ChatGPT, Claude, Gemini and Perplexity and read every answer: who is named, and which sites they quote." },
    { t: "Fix your site and get you where AI looks.", d: "We open your site to the AI crawlers, publish answer articles on your own domain, and set up your profiles on the sites the assistants cite. You see every article 2 days before it goes live." },
    { t: "Re-ask every two weeks and push.", d: "The same questions, counted against day 0. Wherever you're still missing, that's the next push." },
  ],
  howCount: "How we count",
  faqNoBuy: " No one can buy a set spot in an AI answer, and we don't sell one.",
  faqLegitQ: "How do you do it? Is it legit?",
  faqLegitA: "We work only on what the assistants read: your own site, the indexes they search, and the sites they quote. No fake reviews, no paid links, no access to your ChatGPT account. You approve every article before it goes live.",
  faqFastQ: "How fast will we see it?",
  faqFastA: "Setup runs in the first two weeks: your site opened to the AI crawlers and set up in the indexes the assistants search. New articles go out every month after that, and you see the count against day 0 on day 45 and day 90.",
  faqCostQ: "What does it cost and how do we pay?",
  faqCostA: (audit: string, sprint: string, support: string) =>
    `An AI Visibility Audit is ${audit}, paid once upfront and credited to the sprint if you start it within 30 days. The 90-Day Sprint is ${sprint}, in two payments: half at the start, half on day 45. After the sprint, support is ${support} a month, 3 months minimum. Card payment on our checkout page.`,
  faqWorkQ: "What if it doesn't work?",
  faqWorkPre: "Then the next 90 days of work are on us.",
  faqWorkPost: "Counted on your day-0 questions, against day 0.",
  faqClaimQ: "I claimed my business in ChatGPT. Isn't that enough?",
  faqClaimA: "It's worth doing, but OpenAI says a claimed profile doesn't change how visible you are in ChatGPT. Who gets recommended depends on what the assistants find about you on the web. That's the part we work on.",
  faqClaimSource: "OpenAI's help page",
  faqMore: "More questions →",
  applyOr: "Or book 30 minutes with Kiryl →",

  // FAQ: the same 15 questions in the same order in every language
  faqTitle: "Questions",
  faq: ({ sample, audit, sprint, sprintHalf, support }: FaqVars): Faq => [
    { q: "What is ItGrows?", a: ENTITY_ABOUT[0] },
    {
      q: "Will ChatGPT name us?",
      a: "That's the job, and we back it. If on day 90 of the sprint AI assistants don't name you more often than on day 0, the next 90 days of work are on us.* We open your site to the assistants' crawlers, get your pages into the index each one searches, publish the answers they quote on your own domain, and prepare your profiles on the sites they cite. On day 45 and day 90 we re-ask your customers' questions to ChatGPT, Claude, Gemini and Perplexity, show you the count against day 0, and push wherever you're still missing. Conditions of the guarantee: itgrows.ai/terms#growth-guarantee.",
    },
    {
      // 06.12.2026 funnel review: the owner's first doubt is "does this work for a business like mine, here?"
      q: "Does this work for a local practice or contractor?",
      a: "Yes. If you serve one area, your 20 questions name your city and country, the way your customers ask (\"best dentist in Austin, TX\"), and we track who is named in your place there. One of our clients is a local orthopaedic practice: Google showed it in its AI answers 3,928 times in 28 days, up from 181 (data to 23 November 2026). The 30-second check shows where you stand.",
    },
    {
      q: "What do we lose by waiting?",
      a: "The customers who are asking right now. 45% of US consumers use ChatGPT and other AI tools for local business recommendations, up from 6% a year earlier (BrightLocal, 2026). 69% of B2B software buyers chose a different vendor than they had planned because a chatbot recommended it (G2, March 2026). Each answer names a few businesses. If you're not one of them, the customer goes to whoever is.",
    },
    {
      q: "How will we know it's working?",
      a: "You see it on day 45 and day 90 of the sprint, and every two weeks in support. The same questions your customers ask go to ChatGPT, Claude, Gemini and Perplexity, 3 times each, and we count against day 0 the answers that name you and the sites they cite. On blogs we host, the server log also shows AI crawlers fetching your pages and assistants pulling specific articles into live answers: ChatGPT-User and Perplexity-User only show up mid-conversation.",
    },
    {
      q: "How fast do we start?",
      a: "Setup runs in the first two weeks: your site opened to the AI crawlers and set up in the indexes the assistants search. New articles go out every month after that, and you see the count against day 0 on day 45 and day 90. The assistants are forming their picks in your field now. Every month you wait, those picks go to someone else.",
    },
    {
      q: "How is this different from an SEO agency?",
      a: "An SEO agency chases rankings in one index. In ChatGPT your customer doesn't see rankings: they read one answer that names a few businesses. Each assistant searches a different index (Bing, Brave, Google or its own), so we work all four and count names, not positions. And we do the work instead of advising: where a fix needs your developer, we hand over the exact lines and check that it worked.",
    },
    {
      q: "Is this AI blog spam on my domain?",
      a: "No. Every article is researched on live search, every source is read before it is cited, and an editor pass checks each claim against your facts. You set the positions, and you see every article 2 days before it goes live: edit it or stop it. Nothing goes out that you wouldn't put your name on.",
    },
    {
      q: "Do you give us a guide to do it ourselves, or do the work?",
      a: "We do the work. The detailed report shows where you stand in all four assistants and who is named instead of you; the AI Visibility Audit adds why, and a 90-day plan to get you in. In the 90-Day Sprint we carry it out: answer pages on your domain, crawler and indexing fixes, your profiles on the sites the assistants quote, and measurements on day 0, 45 and 90. From you: approving articles, and the few logins only you can give.",
    },
    {
      q: "Which assistants do you cover?",
      a: "ChatGPT, Claude, Gemini and Perplexity. We ask each one through its own API with web search on, the way your customers get their answers. In the audit and the sprint every question is asked three times, because answers vary; the detailed report asks each question once.",
    },
    {
      q: "What does the detailed report cost?",
      a: `The full report comes with an account, one site per account. The quick check on this page takes about 30 seconds: 5 questions to ChatGPT and Perplexity, with one answer shown right away and all five once you create an account. With the account we also build the detailed report for your site — 20 questions to ChatGPT, Claude, Gemini and Perplexity — and all of it is open: every answer, everyone named instead of you, the sites the assistants quote, and our plan to get you in. A real one: itgrows.ai${sample}.`,
    },
    {
      q: "What does it cost?",
      a: `Three steps. The AI Visibility Audit, ${audit} once: 240 answers (20 questions × 4 assistants × 3 asks), who is named instead of you and why, a 90-day plan and a 30-minute review; its price is credited to the sprint if you start it within 30 days. The 90-Day Sprint, ${sprint}: setup and site fixes, up to 12 articles a month, profiles on the sites AI quotes, measurements on day 0, 45 and 90, and a report; ${sprintHalf} at the start and ${sprintHalf} on day 45. Support after the sprint, ${support} a month, 3 months minimum. The detailed report is included with an account.`,
    },
    {
      q: "Who is this for?",
      a: "Any business whose customers ask an AI assistant before they buy: who to hire, which product to pick, who to call nearby. If you have real expertise and competitors who would gladly take your customers, it's for you. The 30-second check shows whether ChatGPT and Perplexity name you.",
    },
    {
      q: "Will this send us traffic from ChatGPT?",
      a: "The prize is the name, not the click. Assistants usually answer in place: your customer gets a shortlist instead of ten links and picks from it. We get you onto that shortlist, and count whether you're named and linked.",
    },
    {
      q: "Is ItGrows a LinkedIn tool or an AI visibility service?",
      a: "An AI visibility (GEO) service for businesses. The LinkedIn and X post drafting you may have seen is a separate product for founders and experts, at itgrows.ai/personal.",
    },
    { q: "I use ItGrows for LinkedIn. Where is my cabinet?", a: "Where it always was: Sign in, then LinkedIn & X cabinet. Nothing changed for your posts, plan or billing." },
  ],

  // The two tools
  toolsTitle: "Two quick checks",
  toolsLead: "Find out what's keeping you out of the answer.",
  quickChecks: [
    { title: "Does ChatGPT recommend you, or a competitor?", line: "Five questions your buyers ask, put live to ChatGPT and Perplexity, and who gets named instead of you." },
    { title: "Is your site locking AI out?", line: "Your sitemap pages against robots.txt for GPTBot, ClaudeBot, PerplexityBot and more." },
  ],
  runIt: "Run it",

  // Latest guides (the guides themselves are in English)
  guidesTitle: "Guides on AI visibility",
  // Our own rankings under the guides (lib/geo-guides.ts RANKINGS; German ones on /de, English elsewhere)
  rankingsTitle: "Our rankings",
  allGuides: "All guides →",
  expertsBlog: "How AI assistants find and name experts →",
  // Our English-only pages (26 Nov 2026): /pricing, /business/how-we-measure-ai-visibility, /business/geo-for-apps.
  pricingPage: "Pricing in detail: every way to pay, what the plan includes, questions →",
  methodPage: "How we measure AI visibility →",
  appsPage: "GEO for apps, on our own apps →",
}

export default defineMessages(en, {
  de: {
    metaTitle: "Empfiehlt KI Ihr Unternehmen oder Ihre Wettbewerber? | ItGrows",
    metaDescription:
      "Sehen Sie in 30 Sekunden, ob ChatGPT und Perplexity Sie oder Ihre Wettbewerber nennen. Wir bringen Sie in die Antworten von ChatGPT, Claude, Gemini und Perplexity.",
    ogTitle: "Empfiehlt KI Ihr Unternehmen oder Ihre Wettbewerber?",
    ogDescription: "Sehen Sie in 30 Sekunden, ob ChatGPT und Perplexity Sie oder Ihre Wettbewerber nennen. Dann bringen wir Sie in die Antworten.",

    orgDescription:
      "ItGrows ist ein Dienst für KI-Sichtbarkeit (Generative Engine Optimization, GEO), der dafür sorgt, dass Unternehmen genannt werden, wenn ihre Kunden ChatGPT, Claude, Gemini und Perplexity fragen: Er veröffentlicht Antwortseiten auf der eigenen Website des Unternehmens, macht die Website für KI-Crawler und Suchindizes lesbar und stellt die Fragen der Kunden alle zwei Wochen erneut allen vier Assistenten.",
    appName: "ItGrows KI-Sichtbarkeitscheck",
    appDescription:
      "Ein 30-Sekunden-Check, ob ChatGPT und Perplexity ein Unternehmen nennen, wenn seine Kunden fragen: fünf Kundenfragen, aus der Website abgeleitet und live mit Websuche beantwortet, dazu die stattdessen genannten Unternehmen und die zitierten Websites. Eine Antwort sofort, alle fünf, sobald Sie ein Konto anlegen.",
    serviceName: "ItGrows — KI-Sichtbarkeit (GEO)",
    serviceType: "Generative Engine Optimization und Veröffentlichung von Inhalten",
    serviceDescription:
      "Sorgt dafür, dass ein Unternehmen genannt wird, wenn seine Kunden ChatGPT, Claude, Gemini und Perplexity fragen: Antwortartikel auf der eigenen Domain des Unternehmens, Korrekturen bei Crawler-Zugriff und Indexierung, vorbereitete Profile auf den Websites, die die Assistenten zitieren, und alle zwei Wochen die Fragen der Kunden erneut an alle vier Assistenten.",
    offerReport: "Ausführlicher Bericht zur KI-Sichtbarkeit",
    offerAudit: "Audit der KI-Sichtbarkeit, einmalig",
    offerSprint: "90-Tage-Sprint, zwei Zahlungen: zum Start und an Tag 45",
    offerSupport: "Betreuung nach dem Sprint, monatlich, mindestens 3 Monate",

    navWhy: "Warum jetzt",
    navHow: "So funktioniert es",
    navPricing: "Preise",
    navTools: "Tools",
    navGuides: "Leitfäden",
    navLinkedIn: "LinkedIn- & X-Posts",
    checkMySite: "Website prüfen",

    h1: "ChatGPT empfiehlt schon heute Unternehmen wie Ihres. Prüfen Sie, ob es <g>Sie nennt oder Ihren Wettbewerber.</g>",
    heroPlain: (month: string, setup: string) =>
      `Wir sorgen dafür, dass ChatGPT, Claude, Gemini und Perplexity Ihr Unternehmen nennen: Antwortartikel auf Ihrer Website, technische Korrekturen und Profile auf den Seiten, die KI zitiert. ${month} pro Monat + ${setup} Einrichtung.`,

    founder: (from) =>
      `<b>Gründer oder Experte?</b> ItGrows entwirft auch Ihre LinkedIn- und X-Posts in Ihrer eigenen Stimme — ab ${from}/Monat, 14 Tage zum Testen.`,
    founderCta: "LinkedIn- & X-Posts →",
    openCabinet: "Zu Ihrem Bereich",

    talkFirst: "Noch unsicher? 30 Minuten mit Kiryl, dem Gründer →",
    liPlans: (personal, duo, allIn) =>
      `LinkedIn- & X-Ghostwriting: Personal ${personal} · Duo ${duo} · All-in ${allIn} — <link>Pläne ansehen</link>`,

    writeTitle: "Fragen Sie einen Menschen, bevor Sie starten",
    writeLead: "Ihre Website, Ihre Branche, wer an Ihrer Stelle genannt wird: Fragen Sie, was Sie wollen. Kiryl, der Gründer, antwortet innerhalb eines Tages.",
    // 09.12.2026 rebuild (7_funnel.md): header button, proof line, 3 steps, the 6 questions, the contact block.
    navCheck: "Prüfen, ob ChatGPT mich empfiehlt",
    heroProof: "Orthopädische Praxis in Bonn: ×21,7 Einblendungen in Googles KI-Antworten in 28 Tagen →",
    howKicker: "So bringen wir Sie in die Antworten",
    howH2: "Drei Schritte. Wir erledigen alle.",
    howSteps: [
      { t: "Herausfinden, wer statt Ihnen genannt wird.", d: "Wir stellen ChatGPT, Claude, Gemini und Perplexity die 20 Fragen Ihrer Kunden und lesen jede Antwort: wer genannt wird und welche Seiten zitiert werden." },
      { t: "Ihre Website reparieren und Sie dorthin bringen, wo KI sucht.", d: "Wir öffnen Ihre Website für die KI-Crawler, veröffentlichen Antwortartikel auf Ihrer eigenen Domain und richten Ihre Profile auf den Seiten ein, die die Assistenten zitieren. Jeden Artikel sehen Sie 2 Tage vor der Veröffentlichung." },
      { t: "Alle zwei Wochen neu fragen und nachlegen.", d: "Dieselben Fragen, gezählt gegen Tag 0. Wo Sie noch fehlen, setzen wir als Nächstes an." },
    ],
    howCount: "So zählen wir",
    faqNoBuy: " Einen festen Platz in einer KI-Antwort kann niemand kaufen, und wir verkaufen keinen.",
    faqLegitQ: "Wie machen Sie das? Ist das seriös?",
    faqLegitA: "Wir arbeiten nur an dem, was die Assistenten lesen: Ihre eigene Website, die Indizes, die sie durchsuchen, und die Seiten, die sie zitieren. Keine gefälschten Bewertungen, keine gekauften Links, kein Zugriff auf Ihr ChatGPT-Konto. Jeden Artikel geben Sie frei, bevor er online geht.",
    faqFastQ: "Wie schnell sehen wir etwas?",
    faqFastA: "Die Einrichtung läuft in den ersten zwei Wochen: Ihre Website wird für die KI-Crawler geöffnet und in den Indizes eingerichtet, die die Assistenten durchsuchen. Danach erscheinen jeden Monat neue Artikel, und alle zwei Wochen sehen Sie die Zählung gegen Tag 0.",
    faqCostQ: "Was kostet es und wie zahlen wir?",
    faqCostA: (audit: string, sprint: string, support: string) =>
      `Das Audit der KI-Sichtbarkeit kostet ${audit}, einmalig im Voraus, und wird auf den Sprint angerechnet, wenn Sie ihn innerhalb von 30 Tagen starten. Der 90-Tage-Sprint kostet ${sprint}, in zwei Zahlungen: die Hälfte zum Start, die Hälfte an Tag 45. Danach kostet die Betreuung ${support} pro Monat, mindestens 3 Monate. Zahlung per Karte auf unserer Checkout-Seite.`,
    faqWorkQ: "Und wenn es nicht funktioniert?",
    faqWorkPre: "Dann arbeiten wir die nächsten 90 Tage ohne Berechnung.",
    faqWorkPost: "Gezählt an Ihren Fragen von Tag 0, gegen Tag 0.",
    faqClaimQ: "Ich habe mein Unternehmen in ChatGPT beansprucht. Reicht das nicht?",
    faqClaimA: "Das lohnt sich, aber laut OpenAI ändert ein beanspruchtes Profil nichts daran, wie sichtbar Sie in ChatGPT sind. Wer empfohlen wird, hängt davon ab, was die Assistenten im Web über Sie finden. Genau daran arbeiten wir.",
    faqClaimSource: "Hilfeseite von OpenAI",
    faqMore: "Weitere Fragen (auf Englisch) →",
    applyOr: "Oder 30 Minuten mit Kiryl buchen →",

    faqTitle: "Fragen",
    faq: ({ sample, audit, sprint, sprintHalf, support }) => [
      {
        q: "Was ist ItGrows?",
        a: "ItGrows sorgt dafür, dass ein Unternehmen genannt wird, wenn seine Kunden einen KI-Assistenten fragen. Wir stellen ChatGPT, Claude, Gemini und Perplexity die Fragen, die diese Kunden stellen, jeweils 3-mal, und sehen, wer an seiner Stelle genannt wird und welche Websites zitiert werden. Dann erledigen wir die Arbeit: Wir öffnen die Website für KI-Crawler und Suchindizes, veröffentlichen auf der eigenen Domain des Unternehmens Seiten, die diese Fragen beantworten, und bereiten seine Profile auf den Websites vor, die die Assistenten zitieren. Alle zwei Wochen fragen wir erneut und legen überall nach, wo das Unternehmen noch fehlt.",
      },
      {
        q: "Wird ChatGPT uns nennen?",
        a: "Genau dafür arbeiten wir, und wir stehen dafür ein: Nennen KI-Assistenten Sie an Tag 90 des Sprints nicht öfter als an Tag 0, übernehmen wir die nächsten 90 Tage Arbeit ohne Berechnung.* Wir öffnen Ihre Website für die Crawler der Assistenten, bringen Ihre Seiten in den Index, den jeder von ihnen durchsucht, veröffentlichen auf Ihrer eigenen Domain die Antworten, die sie zitieren, und bereiten Ihre Profile auf den Websites vor, auf die sie sich stützen. Alle zwei Wochen stellen wir ChatGPT, Claude, Gemini und Perplexity die Fragen Ihrer Kunden erneut, zeigen Ihnen die Zählung im Vergleich zu Tag 0 und legen überall nach, wo Sie noch fehlen. Bedingungen der Garantie (auf Englisch): itgrows.ai/terms#growth-guarantee.",
      },
      {
        q: "Was verlieren wir, wenn wir warten?",
        a: "Die Kunden, die genau jetzt fragen. 45 % der US-Verbraucher nutzen ChatGPT und andere KI-Tools für Empfehlungen zu lokalen Unternehmen, ein Jahr zuvor waren es 6 % (BrightLocal, 2026). 69 % der B2B-Softwarekäufer haben sich für einen anderen Anbieter entschieden als geplant, weil ein Chatbot ihn empfohlen hat (G2, März 2026). Jede Antwort nennt ein paar Unternehmen. Sind Sie nicht dabei, geht der Kunde zu dem, der dabei ist.",
      },
      {
        q: "Woran sehen wir, dass es wirkt?",
        a: "Sie sehen es alle zwei Wochen. Dieselben Fragen, die Ihre Kunden stellen, gehen an ChatGPT, Claude, Gemini und Perplexity, jeweils 3-mal, und wir zählen im Vergleich zu Tag 0 die Antworten, die Sie nennen, und die Websites, die sie zitieren. Bei Blogs, die wir hosten, zeigt das Server-Log außerdem, wie KI-Crawler Ihre Seiten abrufen und Assistenten bestimmte Artikel in Live-Antworten holen: ChatGPT-User und Perplexity-User tauchen nur mitten in einem Gespräch auf.",
      },
      {
        q: "Wie schnell legen wir los?",
        a: "Die Einrichtung läuft in den ersten zwei Wochen: Ihre Website wird für die KI-Crawler geöffnet und in den Indizes eingerichtet, die die Assistenten durchsuchen. Danach gehen jeden Monat neue Artikel live, und alle zwei Wochen sehen Sie die Zählung im Vergleich zu Tag 0. Die Assistenten legen sich gerade jetzt fest, wen sie in Ihrer Branche nennen. Mit jedem Monat, den Sie warten, gehen diese Plätze an jemand anderen.",
      },
      {
        q: "Was unterscheidet das von einer SEO-Agentur?",
        a: "Eine SEO-Agentur jagt Rankings in einem einzigen Index. In ChatGPT sieht Ihr Kunde keine Rankings: Er liest eine Antwort, die ein paar Unternehmen nennt. Jeder Assistent durchsucht einen anderen Index (Bing, Brave, Google oder einen eigenen), also bearbeiten wir alle vier und zählen Nennungen, nicht Positionen. Und wir erledigen die Arbeit, statt zu beraten: Wo eine Korrektur Ihren Entwickler braucht, geben wir ihm die genauen Zeilen und prüfen, ob sie gewirkt hat.",
      },
      {
        q: "Ist das KI-Blog-Spam auf meiner Domain?",
        a: "Nein. Jeder Artikel wird mit Live-Suche recherchiert, jede Quelle wird gelesen, bevor sie zitiert wird, und ein Lektorat prüft jede Aussage anhand Ihrer Fakten. Sie legen die Positionen fest und sehen jeden Artikel 2 Tage vor der Veröffentlichung: Bearbeiten Sie ihn oder stoppen Sie ihn. Es geht nichts raus, was Sie nicht mit Ihrem Namen unterschreiben würden.",
      },
      {
        q: "Geben Sie uns eine Anleitung zum Selbermachen, oder erledigen Sie die Arbeit?",
        a: "Wir erledigen die Arbeit. Der ausführliche Bericht zeigt, wo Sie in allen vier Assistenten stehen und wer statt Ihnen genannt wird; das Audit der KI-Sichtbarkeit ergänzt das Warum und einen 90-Tage-Plan, der Sie in die Antworten bringt. Im 90-Tage-Sprint setzen wir ihn um: Antwortseiten auf Ihrer Domain, Korrekturen bei Crawler-Zugriff und Indexierung, Ihre Profile auf den Websites, die die Assistenten zitieren, und Messungen an Tag 0, 45 und 90. Von Ihnen: Artikel freigeben und die wenigen Zugänge, die nur Sie geben können.",
      },
      {
        q: "Welche Assistenten decken Sie ab?",
        a: "ChatGPT, Claude, Gemini und Perplexity. Wir fragen jeden über seine eigene API mit aktivierter Websuche, so wie Ihre Kunden ihre Antworten bekommen. Im Audit und im Sprint stellen wir jede Frage dreimal, weil die Antworten schwanken; der ausführliche Bericht stellt jede Frage einmal.",
      },
      {
        q: "Was kostet der ausführliche Bericht?",
        a: `Der vollständige Bericht ist mit einem Konto inklusive, für eine Website pro Konto. Der Schnellcheck auf dieser Seite dauert etwa 30 Sekunden: 5 Fragen an ChatGPT und Perplexity; eine Antwort sehen Sie sofort, alle fünf, sobald Sie ein Konto anlegen. Mit dem Konto erstellen wir außerdem den ausführlichen Bericht für Ihre Website — 20 Fragen an ChatGPT, Claude, Gemini und Perplexity —, und alles darin ist offen: jede Antwort, alle, die statt Ihnen genannt werden, die Websites, die die Assistenten zitieren, und unser Maßnahmenplan, mit dem wir Sie in die Antworten bringen. Ein echtes Beispiel (auf Englisch): itgrows.ai${sample}.`,
      },
      {
        q: "Was kostet es?",
        a: `Drei Stufen. Das Audit der KI-Sichtbarkeit, einmalig ${audit}: 240 Antworten (20 Fragen × 4 Assistenten × 3 Durchläufe), wer statt Ihnen genannt wird und warum, ein 90-Tage-Plan und eine 30-minütige Besprechung; der Preis wird auf den Sprint angerechnet, wenn Sie ihn innerhalb von 30 Tagen starten. Der 90-Tage-Sprint, ${sprint}: Einrichtung und Korrekturen der Website, bis zu 12 Artikel pro Monat, Profile auf den Seiten, die KI zitiert, Messungen an Tag 0, 45 und 90 und ein Bericht; ${sprintHalf} zum Start und ${sprintHalf} an Tag 45. Betreuung nach dem Sprint, ${support} pro Monat, mindestens 3 Monate. Der ausführliche Bericht ist mit einem Konto inklusive.`,
      },
      {
        q: "Für wen ist das?",
        a: "Für jedes Unternehmen, dessen Kunden vor dem Kauf einen KI-Assistenten fragen: wen man beauftragt, welches Produkt man nimmt, wen man in der Nähe anruft. Wenn Sie echte Expertise haben und Wettbewerber, die Ihnen gern die Kunden abnehmen würden, ist es für Sie. Der 30-Sekunden-Check zeigt, ob ChatGPT und Perplexity Sie nennen.",
      },
      {
        q: "Bringt uns das Traffic von ChatGPT?",
        a: "Was zählt, ist die Nennung, nicht der Klick. Assistenten antworten meist direkt im Chat: Ihr Kunde bekommt statt zehn Links eine kurze Auswahl und entscheidet sich daraus. Wir bringen Sie in diese Auswahl und zählen alle zwei Wochen, ob Sie genannt und verlinkt werden.",
      },
      {
        q: "Ist ItGrows ein LinkedIn-Tool oder ein Dienst für KI-Sichtbarkeit?",
        a: "Ein Dienst für KI-Sichtbarkeit (GEO) für Unternehmen. Die Entwürfe für LinkedIn- und X-Posts, die Sie vielleicht kennen, sind ein separates Produkt für Gründer und Experten unter itgrows.ai/personal.",
      },
      {
        q: "Ich nutze ItGrows für LinkedIn. Wo ist mein Bereich?",
        a: "Wo er immer war: Anmelden, dann LinkedIn- & X-Bereich. An Ihren Posts, Ihrem Plan und Ihrer Abrechnung hat sich nichts geändert.",
      },
    ],

    toolsTitle: "Zwei schnelle Checks",
    toolsLead: "Finden Sie heraus, was Sie aus der Antwort heraushält.",
    quickChecks: [
      { title: "Empfiehlt ChatGPT Sie – oder einen Wettbewerber?", line: "Fünf Fragen, die Ihre Kunden stellen, live an ChatGPT und Perplexity – und wer statt Ihnen genannt wird." },
      { title: "Sperrt Ihre Website die KI aus?", line: "Die Seiten Ihrer Sitemap, geprüft gegen robots.txt für GPTBot, ClaudeBot, PerplexityBot und weitere." },
    ],
    runIt: "Jetzt starten",

    guidesTitle: "Leitfäden zur KI-Sichtbarkeit",
    rankingsTitle: "Unsere Rankings",
    allGuides: "Alle Leitfäden →",
    expertsBlog: "Wie KI-Assistenten Experten finden und nennen →",
    // Our English-only pages (26 Nov 2026): /pricing, /business/how-we-measure-ai-visibility, /business/geo-for-apps.
    pricingPage: "Preise im Detail: alle Zahlungsarten, Leistungen, Fragen (auf Englisch) →",
    methodPage: "So messen wir KI-Sichtbarkeit (auf Englisch) →",
    appsPage: "GEO für Apps, an unseren eigenen Apps (auf Englisch) →",
  },

  fr: {
    metaTitle: "L’IA recommande-t-elle votre entreprise, ou vos concurrents ? | ItGrows",
    metaDescription:
      "Voyez en 30 secondes si ChatGPT et Perplexity citent votre entreprise ou vos concurrents. Nous vous faisons citer par ChatGPT, Claude, Gemini et Perplexity.",
    ogTitle: "L’IA recommande-t-elle votre entreprise, ou vos concurrents ?",
    ogDescription: "Voyez en 30 secondes si ChatGPT et Perplexity citent votre entreprise ou vos concurrents. Ensuite, nous vous faisons citer.",

    orgDescription:
      "ItGrows est un service de visibilité dans l’IA (generative engine optimization, GEO) qui fait mentionner les entreprises quand leurs clients interrogent ChatGPT, Claude, Gemini et Perplexity : il publie des pages de réponse sur le propre site de l’entreprise, rend le site lisible pour les robots d’IA et les index de recherche, et repose les questions des clients aux quatre assistants toutes les deux semaines.",
    appName: "Test de visibilité IA ItGrows",
    appDescription:
      "Une vérification en 30 secondes : ChatGPT et Perplexity mentionnent-ils une entreprise quand ses clients posent la question ? Cinq questions de clients générées à partir du site, posées en direct avec la recherche web, avec les entreprises mentionnées à sa place et les sites cités. Une réponse tout de suite, les cinq dès que vous créez un compte.",
    serviceName: "ItGrows — visibilité dans l’IA (GEO)",
    serviceType: "Optimisation pour les moteurs génératifs et publication de contenus",
    serviceDescription:
      "Fait mentionner une entreprise quand ses clients interrogent ChatGPT, Claude, Gemini et Perplexity : des articles de réponse sur le propre domaine de l’entreprise, des corrections de l’accès des robots et de l’indexation, des profils préparés sur les sites que citent les assistants, et les questions des clients reposées aux quatre assistants toutes les deux semaines.",
    offerReport: "Rapport détaillé de visibilité dans l’IA",
    offerAudit: "Audit de visibilité IA, paiement unique",
    offerSprint: "Sprint de 90 jours, deux paiements : au lancement et au jour 45",
    offerSupport: "Suivi après le sprint, mensuel, 3 mois minimum",

    navWhy: "Pourquoi maintenant",
    navHow: "Fonctionnement",
    navPricing: "Tarifs",
    navTools: "Outils",
    navGuides: "Guides",
    navLinkedIn: "LinkedIn et X",
    checkMySite: "Vérifier mon site",

    h1: "ChatGPT recommande déjà des entreprises comme la vôtre. Voyez s’il cite <g>vous, ou votre concurrent.</g>",
    heroPlain: (month: string, setup: string) =>
      `Nous faisons citer votre entreprise quand vos clients interrogent ChatGPT, Claude, Gemini et Perplexity : articles de réponse sur votre site, corrections techniques et profils sur les sites que l’IA cite. ${month} par mois + ${setup} de mise en place.`,

    founder: (from) =>
      `<b>Fondateur ou expert ?</b> ItGrows rédige aussi vos posts LinkedIn et X dans votre style — à partir de ${from}/mois, 14 jours d’essai.`,
    founderCta: "Posts LinkedIn et X →",
    openCabinet: "Ouvrir votre espace",

    talkFirst: "Pas encore sûr ? 30 minutes avec Kiryl, le fondateur →",
    liPlans: (personal, duo, allIn) =>
      `Ghostwriting LinkedIn et X : Personal ${personal} · Duo ${duo} · All-in ${allIn} — <link>voir les formules</link>`,

    writeTitle: "Posez vos questions à une personne avant de commencer",
    writeLead: "Votre site, votre secteur, qui est cité à votre place : demandez ce que vous voulez. Kiryl, le fondateur, répond sous 24 heures.",
    // 09.12.2026 rebuild (7_funnel.md): header button, proof line, 3 steps, the 6 questions, the contact block.
    navCheck: "ChatGPT me recommande-t-il ?",
    heroProof: "Cabinet d’orthopédie à Bonn : ×21,7 affichages dans les réponses IA de Google en 28 jours →",
    howKicker: "Comment nous vous faisons citer",
    howH2: "Trois étapes. Nous les faisons toutes.",
    howSteps: [
      { t: "Trouver qui est cité à votre place.", d: "Nous posons les 20 questions de vos clients à ChatGPT, Claude, Gemini et Perplexity et lisons chaque réponse : qui est cité, et quels sites sont repris." },
      { t: "Corriger votre site et vous placer là où l’IA regarde.", d: "Nous ouvrons votre site aux robots d’IA, publions des articles de réponse sur votre propre domaine et créons vos profils sur les sites que citent les assistants. Vous voyez chaque article 2 jours avant sa publication." },
      { t: "Reposer les questions toutes les deux semaines et pousser.", d: "Les mêmes questions, comptées par rapport au jour 0. Là où vous manquez encore, c’est la prochaine poussée." },
    ],
    howCount: "Comment nous comptons",
    faqNoBuy: " Personne ne peut acheter une place garantie dans une réponse d’IA, et nous n’en vendons pas.",
    faqLegitQ: "Comment faites-vous ? Est-ce légitime ?",
    faqLegitA: "Nous travaillons uniquement sur ce que lisent les assistants : votre propre site, les index qu’ils consultent et les sites qu’ils citent. Pas de faux avis, pas de liens payés, aucun accès à votre compte ChatGPT. Vous validez chaque article avant sa mise en ligne.",
    faqFastQ: "En combien de temps verrons-nous un résultat ?",
    faqFastA: "La mise en place se fait les deux premières semaines : votre site ouvert aux robots d’IA et configuré dans les index que consultent les assistants. Ensuite, de nouveaux articles paraissent chaque mois, et toutes les deux semaines vous voyez le décompte par rapport au jour 0.",
    faqCostQ: "Combien ça coûte et comment payer ?",
    faqCostA: (audit: string, sprint: string, support: string) =>
      `L’audit de visibilité IA coûte ${audit}, payé une fois d’avance, et il est déduit du sprint si vous le lancez dans les 30 jours. Le Sprint de 90 jours coûte ${sprint}, en deux paiements : la moitié au lancement, la moitié au jour 45. Ensuite, le suivi coûte ${support} par mois, 3 mois minimum. Paiement par carte sur notre page de paiement.`,
    faqWorkQ: "Et si ça ne marche pas ?",
    faqWorkPre: "Alors les 90 jours de travail suivants sont pour nous.",
    faqWorkPost: "Compté sur vos questions du jour 0, par rapport au jour 0.",
    faqClaimQ: "J’ai revendiqué mon entreprise dans ChatGPT. Ça ne suffit pas ?",
    faqClaimA: "C’est utile, mais selon OpenAI un profil revendiqué ne change pas votre visibilité dans ChatGPT. Qui est recommandé dépend de ce que les assistants trouvent sur vous sur le web. C’est là que nous intervenons.",
    faqClaimSource: "page d’aide d’OpenAI",
    faqMore: "Plus de questions (en anglais) →",
    applyOr: "Ou réservez 30 minutes avec Kiryl →",

    faqTitle: "Questions fréquentes",
    faq: ({ sample, audit, sprint, sprintHalf, support }) => [
      {
        q: "Qu’est-ce qu’ItGrows ?",
        a: "ItGrows fait mentionner une entreprise quand ses clients interrogent un assistant IA. Nous posons à ChatGPT, Claude, Gemini et Perplexity les questions que posent ces clients, 3 fois chacune, et voyons qui est mentionné à sa place et quels sites sont cités. Puis nous faisons le travail : nous ouvrons le site aux robots d’IA et aux index de recherche, publions sur le propre domaine de l’entreprise des pages qui répondent à ces questions, et préparons ses profils sur les sites que citent les assistants. Toutes les deux semaines, nous reposons les questions et poussons partout où l’entreprise manque encore.",
      },
      {
        q: "ChatGPT va-t-il nous mentionner ?",
        a: "C’est notre travail, et nous nous y engageons. Si au jour 90 du sprint les assistants IA ne vous citent pas plus souvent qu’au jour 0, les 90 jours de travail suivants sont pour nous.* Nous ouvrons votre site aux robots des assistants, faisons entrer vos pages dans l’index où chacun cherche, publions sur votre propre domaine les réponses qu’ils citent et préparons vos profils sur les sites qui leur servent de sources. Toutes les deux semaines, nous reposons les questions de vos clients à ChatGPT, Claude, Gemini et Perplexity, vous montrons le décompte comparé au jour 0 et poussons partout où vous manquez encore. Conditions de la garantie (en anglais) : itgrows.ai/terms#growth-guarantee.",
      },
      {
        q: "Que perdons-nous à attendre ?",
        a: "Les clients qui posent la question en ce moment. 45 % des consommateurs américains utilisent ChatGPT et d’autres outils d’IA pour obtenir des recommandations d’entreprises locales, contre 6 % un an plus tôt (BrightLocal, 2026). 69 % des acheteurs de logiciels B2B ont choisi un autre fournisseur que prévu parce qu’un chatbot le recommandait (G2, mars 2026). Chaque réponse mentionne quelques entreprises. Si vous n’y figurez pas, le client part chez ceux qui y figurent.",
      },
      {
        q: "Comment saurons-nous que ça marche ?",
        a: "Vous le voyez toutes les deux semaines. Les questions que posent vos clients partent à ChatGPT, Claude, Gemini et Perplexity, 3 fois chacune, et nous comptons, par rapport au jour 0, les réponses qui vous mentionnent et les sites qu’elles citent. Sur les blogs que nous hébergeons, le journal serveur montre aussi les robots d’IA qui récupèrent vos pages et les assistants qui puisent des articles précis pour des réponses en direct : ChatGPT-User et Perplexity-User n’apparaissent qu’en pleine conversation.",
      },
      {
        q: "En combien de temps démarre-t-on ?",
        a: "La mise en place se fait dans les deux premières semaines : votre site ouvert aux robots d’IA et configuré dans les index où cherchent les assistants. Ensuite, de nouveaux articles sortent chaque mois, et toutes les deux semaines vous voyez le décompte comparé au jour 0. Les assistants sont en train de faire leurs choix dans votre secteur. Chaque mois d’attente, ces places vont à quelqu’un d’autre.",
      },
      {
        q: "En quoi est-ce différent d’une agence SEO ?",
        a: "Une agence SEO court après des positions dans un seul index. Dans ChatGPT, votre client ne voit pas de classement : il lit une réponse qui mentionne quelques entreprises. Chaque assistant cherche dans un index différent (Bing, Brave, Google ou le sien), alors nous travaillons les quatre et comptons des mentions, pas des positions. Et nous faisons le travail au lieu de conseiller : quand une correction demande votre développeur, nous lui remettons les lignes exactes et vérifions qu’elle a fonctionné.",
      },
      {
        q: "Est-ce du spam de blog généré par IA sur mon domaine ?",
        a: "Non. Chaque article est documenté par une recherche en direct, chaque source est lue avant d’être citée, et une relecture éditoriale vérifie chaque affirmation au regard de vos faits. C’est vous qui fixez vos prises de position, et vous voyez chaque article 2 jours avant sa mise en ligne : modifiez-le ou arrêtez-le. Rien ne sort que vous ne signeriez pas de votre nom.",
      },
      {
        q: "Nous donnez-vous un guide pour le faire nous-mêmes, ou faites-vous le travail ?",
        a: "Nous faisons le travail. Le rapport détaillé montre où vous en êtes dans les quatre assistants et qui est mentionné à votre place ; l’audit de visibilité IA y ajoute le pourquoi et un plan sur 90 jours pour vous faire entrer dans les réponses. Pendant le Sprint de 90 jours, nous l’exécutons : pages de réponse sur votre domaine, corrections de l’accès des robots et de l’indexation, vos profils sur les sites que citent les assistants, et des mesures aux jours 0, 45 et 90. De votre côté : valider les articles, et les quelques accès que vous seul pouvez donner.",
      },
      {
        q: "Quels assistants couvrez-vous ?",
        a: "ChatGPT, Claude, Gemini et Perplexity. Nous interrogeons chacun via sa propre API avec la recherche web activée, comme vos clients obtiennent leurs réponses. Dans l’audit et le sprint, chaque question est posée trois fois, car les réponses varient ; le rapport détaillé pose chaque question une fois.",
      },
      {
        q: "Combien coûte le rapport détaillé ?",
        a: `Le rapport complet est inclus avec un compte, pour un site par compte. La vérification rapide de cette page prend environ 30 secondes : 5 questions à ChatGPT et Perplexity ; une réponse s’affiche tout de suite, les cinq dès que vous créez un compte. Avec ce compte, nous établissons aussi le rapport détaillé de votre site — 20 questions à ChatGPT, Claude, Gemini et Perplexity —, et tout y est consultable : chaque réponse, tous ceux qui sont mentionnés à votre place, les sites que citent les assistants et notre plan d’action pour vous faire entrer dans les réponses. Un vrai rapport (en anglais) : itgrows.ai${sample}.`,
      },
      {
        q: "Combien ça coûte ?",
        a: `Trois étapes. L’audit de visibilité IA, ${audit} une fois : 240 réponses (20 questions × 4 assistants × 3 passages), qui est cité à votre place et pourquoi, un plan sur 90 jours et un échange de 30 minutes ; son prix est déduit du sprint si vous le lancez dans les 30 jours. Le Sprint de 90 jours, ${sprint} : mise en place et corrections du site, jusqu’à 12 articles par mois, profils sur les sites que l’IA cite, mesures aux jours 0, 45 et 90 et un rapport ; ${sprintHalf} au lancement et ${sprintHalf} au jour 45. Le suivi après le sprint, ${support} par mois, 3 mois minimum. Le rapport détaillé est inclus avec un compte.`,
      },
      {
        q: "À qui s’adresse ce service ?",
        a: "À toute entreprise dont les clients interrogent un assistant IA avant d’acheter : qui engager, quel produit choisir, qui appeler près de chez eux. Si vous avez une vraie expertise et des concurrents qui prendraient volontiers vos clients, c’est pour vous. La vérification en 30 secondes montre si ChatGPT et Perplexity vous mentionnent.",
      },
      {
        q: "Cela nous apportera-t-il du trafic depuis ChatGPT ?",
        a: "Ce qui compte, c’est la mention, pas le clic. Les assistants répondent généralement sur place : votre client reçoit une courte liste au lieu de dix liens, et choisit dedans. Nous vous faisons entrer dans cette liste, et comptons toutes les deux semaines si vous êtes mentionné et cité en lien.",
      },
      {
        q: "ItGrows est-il un outil LinkedIn ou un service de visibilité dans l’IA ?",
        a: "Un service de visibilité dans l’IA (GEO) pour les entreprises. La rédaction de posts LinkedIn et X que vous avez peut-être vue est un produit distinct, pour les fondateurs et les experts, sur itgrows.ai/personal.",
      },
      {
        q: "J’utilise ItGrows pour LinkedIn. Où est mon espace ?",
        a: "Là où il a toujours été : Se connecter, puis Espace LinkedIn et X. Rien n’a changé pour vos posts, votre formule ni votre facturation.",
      },
    ],

    toolsTitle: "Deux vérifications rapides",
    toolsLead: "Découvrez ce qui vous tient à l’écart de la réponse.",
    quickChecks: [
      { title: "ChatGPT vous recommande-t-il, ou un concurrent ?", line: "Cinq questions que posent vos clients, posées en direct à ChatGPT et Perplexity, et qui est mentionné à votre place." },
      { title: "Votre site ferme-t-il la porte à l’IA ?", line: "Les pages de votre sitemap confrontées au robots.txt pour GPTBot, ClaudeBot, PerplexityBot et d’autres." },
    ],
    runIt: "Lancer",

    guidesTitle: "Guides sur la visibilité dans l’IA (en anglais)",
    rankingsTitle: "Nos classements (en anglais)",
    allGuides: "Tous les guides →",
    expertsBlog: "Comment les assistants IA trouvent et mentionnent les experts →",
    // Our English-only pages (26 Nov 2026): /pricing, /business/how-we-measure-ai-visibility, /business/geo-for-apps.
    pricingPage: "Les tarifs en détail : modes de paiement, contenu du plan, questions (en anglais) →",
    methodPage: "Comment nous mesurons la visibilité IA (en anglais) →",
    appsPage: "Le GEO pour les applis, sur nos propres applis (en anglais) →",
  },

  es: {
    metaTitle: "¿La IA recomienda su empresa o a su competencia? | ItGrows",
    metaDescription:
      "Vea en 30 segundos si ChatGPT y Perplexity le nombran a usted o a su competencia. Hacemos que ChatGPT, Claude, Gemini y Perplexity le nombren.",
    ogTitle: "¿La IA recomienda su empresa o a su competencia?",
    ogDescription: "Vea en 30 segundos si ChatGPT y Perplexity le nombran a usted o a su competencia. Después hacemos que le nombren.",

    orgDescription:
      "ItGrows es un servicio de visibilidad en IA (generative engine optimization, GEO) que consigue que mencionen a las empresas cuando sus clientes preguntan a ChatGPT, Claude, Gemini y Perplexity: publica páginas de respuesta en el propio sitio web de la empresa, hace que el sitio sea legible para los rastreadores de IA y los índices de búsqueda, y vuelve a plantear las preguntas de los clientes a los cuatro asistentes cada dos semanas.",
    appName: "Comprobación de visibilidad en IA de ItGrows",
    appDescription:
      "Una comprobación de 30 segundos de si ChatGPT y Perplexity mencionan a una empresa cuando sus clientes preguntan: cinco preguntas de clientes generadas a partir del sitio, respondidas en directo con búsqueda web, con las empresas mencionadas en su lugar y los sitios citados. Una respuesta al momento y las cinco en cuanto cree una cuenta.",
    serviceName: "ItGrows — visibilidad en IA (GEO)",
    serviceType: "Optimización para motores generativos y publicación de contenidos",
    serviceDescription:
      "Consigue que mencionen a una empresa cuando sus clientes preguntan a ChatGPT, Claude, Gemini y Perplexity: artículos de respuesta en el propio dominio de la empresa, correcciones del acceso de rastreadores y de la indexación, perfiles preparados en los sitios que citan los asistentes y las preguntas de los clientes planteadas de nuevo a los cuatro asistentes cada dos semanas.",
    offerReport: "Informe detallado de visibilidad en IA",
    offerAudit: "Auditoría de visibilidad en IA, pago único",
    offerSprint: "Sprint de 90 días, dos pagos: al inicio y el día 45",
    offerSupport: "Soporte después del sprint, mensual, mínimo 3 meses",

    navWhy: "Por qué ahora",
    navHow: "Cómo funciona",
    navPricing: "Precios",
    navTools: "Herramientas",
    navGuides: "Guías",
    navLinkedIn: "LinkedIn y X",
    checkMySite: "Comprobar mi sitio",

    h1: "ChatGPT ya recomienda negocios como el suyo. Compruebe si nombra <g>a usted, o a su competencia.</g>",
    heroPlain: (month: string, setup: string) =>
      `Hacemos que ChatGPT, Claude, Gemini y Perplexity nombren su negocio cuando sus clientes preguntan: artículos de respuesta en su web, correcciones técnicas y perfiles en los sitios que cita la IA. ${month} al mes + ${setup} de configuración.`,

    founder: (from) =>
      `<b>¿Fundador o experto?</b> ItGrows también redacta sus publicaciones de LinkedIn y X con su propia voz — desde ${from}/mes, 14 días de prueba.`,
    founderCta: "Publicaciones en LinkedIn y X →",
    openCabinet: "Abrir su panel",

    talkFirst: "¿Aún no lo tiene claro? 30 minutos con Kiryl, el fundador →",
    liPlans: (personal, duo, allIn) =>
      `Ghostwriting para LinkedIn y X: Personal ${personal} · Duo ${duo} · All-in ${allIn} — <link>ver planes</link>`,

    writeTitle: "Pregunte a una persona antes de empezar",
    writeLead: "Su sitio, su sector, a quién nombran en su lugar: pregunte lo que quiera. Kiryl, el fundador, responde en menos de un día.",
    // 09.12.2026 rebuild (7_funnel.md): header button, proof line, 3 steps, the 6 questions, the contact block.
    navCheck: "¿Me recomienda ChatGPT?",
    heroProof: "Consulta de ortopedia en Bonn: ×21,7 impresiones en las respuestas de IA de Google en 28 días →",
    howKicker: "Cómo conseguimos que le nombren",
    howH2: "Tres pasos. Los hacemos todos.",
    howSteps: [
      { t: "Ver a quién nombran en su lugar.", d: "Hacemos las 20 preguntas de sus clientes a ChatGPT, Claude, Gemini y Perplexity y leemos cada respuesta: a quién nombran y qué sitios citan." },
      { t: "Arreglar su web y ponerle donde mira la IA.", d: "Abrimos su web a los rastreadores de IA, publicamos artículos de respuesta en su propio dominio y creamos sus perfiles en los sitios que citan los asistentes. Ve cada artículo 2 días antes de publicarlo." },
      { t: "Volver a preguntar cada dos semanas y seguir empujando.", d: "Las mismas preguntas, contadas frente al día 0. Donde todavía falta, ahí va el siguiente empuje." },
    ],
    howCount: "Cómo contamos",
    faqNoBuy: " Nadie puede comprar un puesto fijo en una respuesta de IA, y nosotros no lo vendemos.",
    faqLegitQ: "¿Cómo lo hacen? ¿Es legítimo?",
    faqLegitA: "Trabajamos solo sobre lo que leen los asistentes: su propia web, los índices que consultan y los sitios que citan. Sin reseñas falsas, sin enlaces pagados, sin acceso a su cuenta de ChatGPT. Usted aprueba cada artículo antes de publicarlo.",
    faqFastQ: "¿Cuándo veremos resultados?",
    faqFastA: "La configuración se hace en las dos primeras semanas: su web abierta a los rastreadores de IA y dada de alta en los índices que consultan los asistentes. Después salen artículos nuevos cada mes, y cada dos semanas ve el recuento frente al día 0.",
    faqCostQ: "¿Cuánto cuesta y cómo se paga?",
    faqCostA: (audit: string, sprint: string, support: string) =>
      `La auditoría de visibilidad en IA cuesta ${audit}, pago único por adelantado, y se descuenta del sprint si lo empieza en 30 días. El Sprint de 90 días cuesta ${sprint}, en dos pagos: la mitad al inicio y la mitad el día 45. Después, el soporte cuesta ${support} al mes, mínimo 3 meses. Pago con tarjeta en nuestra página de pago.`,
    faqWorkQ: "¿Y si no funciona?",
    faqWorkPre: "Entonces los siguientes 90 días de trabajo corren de nuestra cuenta.",
    faqWorkPost: "Contado sobre sus preguntas del día 0, frente al día 0.",
    faqClaimQ: "Ya reclamé mi negocio en ChatGPT. ¿No basta con eso?",
    faqClaimA: "Vale la pena hacerlo, pero OpenAI dice que un perfil reclamado no cambia su visibilidad en ChatGPT. A quién se recomienda depende de lo que los asistentes encuentran sobre usted en la web. En eso trabajamos.",
    faqClaimSource: "página de ayuda de OpenAI",
    faqMore: "Más preguntas (en inglés) →",
    applyOr: "O reserve 30 minutos con Kiryl →",

    faqTitle: "Preguntas",
    faq: ({ sample, audit, sprint, sprintHalf, support }) => [
      {
        q: "¿Qué es ItGrows?",
        a: "ItGrows consigue que mencionen a una empresa cuando sus clientes preguntan a un asistente de IA. Planteamos a ChatGPT, Claude, Gemini y Perplexity las preguntas que hacen esos clientes, 3 veces cada una, y vemos a quién mencionan en su lugar y qué sitios citan. Después hacemos el trabajo: abrimos el sitio a los rastreadores de IA y a los índices de búsqueda, publicamos en el propio dominio de la empresa páginas que responden a esas preguntas y preparamos sus perfiles en los sitios que citan los asistentes. Cada dos semanas volvemos a preguntar y empujamos allí donde la empresa aún no aparece.",
      },
      {
        q: "¿Nos mencionará ChatGPT?",
        a: "Ese es nuestro trabajo, y lo respaldamos. Si el día 90 del sprint los asistentes de IA no le nombran más veces que el día 0, los siguientes 90 días de trabajo corren de nuestra cuenta.* Abrimos su sitio a los rastreadores de los asistentes, metemos sus páginas en el índice en el que busca cada uno, publicamos en su propio dominio las respuestas que citan y preparamos sus perfiles en los sitios en los que se basan. Cada dos semanas volvemos a plantear las preguntas de sus clientes a ChatGPT, Claude, Gemini y Perplexity, le mostramos el recuento frente al día 0 y empujamos allí donde aún no aparece. Condiciones de la garantía (en inglés): itgrows.ai/terms#growth-guarantee.",
      },
      {
        q: "¿Qué perdemos si esperamos?",
        a: "Los clientes que están preguntando ahora mismo. El 45 % de los consumidores de EE. UU. usa ChatGPT y otras herramientas de IA para obtener recomendaciones de negocios locales, frente al 6 % un año antes (BrightLocal, 2026). El 69 % de los compradores de software B2B eligió un proveedor distinto del previsto porque se lo recomendó un chatbot (G2, marzo de 2026). Cada respuesta menciona unas pocas empresas. Si usted no es una de ellas, el cliente se va con quien sí lo es.",
      },
      {
        q: "¿Cómo sabremos que funciona?",
        a: "Lo ve cada dos semanas. Las mismas preguntas que hacen sus clientes van a ChatGPT, Claude, Gemini y Perplexity, 3 veces cada una, y contamos frente al día 0 las respuestas que le mencionan y los sitios que citan. En los blogs que alojamos, el registro del servidor muestra además a los rastreadores de IA descargando sus páginas y a los asistentes usando artículos concretos en respuestas en directo: ChatGPT-User y Perplexity-User solo aparecen en mitad de una conversación.",
      },
      {
        q: "¿Cuánto tardamos en empezar?",
        a: "La configuración inicial se hace en las dos primeras semanas: su sitio abierto a los rastreadores de IA y configurado en los índices en los que buscan los asistentes. Después salen artículos nuevos cada mes, y cada dos semanas ve el recuento frente al día 0. Los asistentes están eligiendo ahora a quién recomendar en su sector. Cada mes que espera, esos puestos se los lleva otro.",
      },
      {
        q: "¿En qué se diferencia de una agencia SEO?",
        a: "Una agencia SEO persigue posiciones en un solo índice. En ChatGPT su cliente no ve posiciones: lee una respuesta que menciona unas pocas empresas. Cada asistente busca en un índice distinto (Bing, Brave, Google o el suyo propio), así que trabajamos los cuatro y contamos menciones, no posiciones. Y hacemos el trabajo en lugar de asesorar: cuando un cambio necesita a su desarrollador, le entregamos las líneas exactas y comprobamos que ha funcionado.",
      },
      {
        q: "¿Es esto spam de blog hecho con IA en mi dominio?",
        a: "No. Cada artículo se investiga con búsqueda en directo, cada fuente se lee antes de citarla y una revisión editorial contrasta cada afirmación con sus datos. Usted define su punto de vista y ve cada artículo 2 días antes de que se publique: edítelo o deténgalo. No sale nada que usted no firmaría con su nombre.",
      },
      {
        q: "¿Nos dan una guía para hacerlo nosotros mismos o hacen ustedes el trabajo?",
        a: "Hacemos el trabajo. El informe detallado muestra dónde está usted en los cuatro asistentes y a quién mencionan en su lugar; la auditoría de visibilidad en IA añade el porqué y un plan de 90 días para que le mencionen. En el Sprint de 90 días lo ejecutamos: páginas de respuesta en su dominio, correcciones del acceso de rastreadores y de la indexación, sus perfiles en los sitios que citan los asistentes y mediciones los días 0, 45 y 90. Por su parte: aprobar artículos y los pocos accesos que solo usted puede dar.",
      },
      {
        q: "¿Qué asistentes cubren?",
        a: "ChatGPT, Claude, Gemini y Perplexity. Preguntamos a cada uno a través de su propia API con la búsqueda web activada, igual que sus clientes obtienen sus respuestas. En la auditoría y el sprint hacemos cada pregunta tres veces, porque las respuestas varían; el informe detallado hace cada pregunta una vez.",
      },
      {
        q: "¿Cuánto cuesta el informe detallado?",
        a: `El informe completo está incluido con una cuenta, para un sitio por cuenta. La comprobación rápida de esta página tarda unos 30 segundos: 5 preguntas a ChatGPT y Perplexity; una respuesta se ve al momento y las cinco, en cuanto cree una cuenta. Con esa cuenta elaboramos también el informe detallado de su sitio — 20 preguntas a ChatGPT, Claude, Gemini y Perplexity —, y todo queda a la vista: cada respuesta, todas las empresas mencionadas en su lugar, los sitios que citan los asistentes y nuestro plan de acción para que le mencionen. Un ejemplo real (en inglés): itgrows.ai${sample}.`,
      },
      {
        q: "¿Cuánto cuesta?",
        a: `Tres pasos. La auditoría de visibilidad en IA, ${audit} una vez: 240 respuestas (20 preguntas × 4 asistentes × 3 repeticiones), a quién nombran en su lugar y por qué, un plan de 90 días y una revisión de 30 minutos; su precio se descuenta del sprint si lo empieza en 30 días. El Sprint de 90 días, ${sprint}: configuración y correcciones de la web, hasta 12 artículos al mes, perfiles en los sitios que cita la IA, mediciones los días 0, 45 y 90 y un informe; ${sprintHalf} al inicio y ${sprintHalf} el día 45. Soporte después del sprint, ${support} al mes, mínimo 3 meses. El informe detallado viene incluido con una cuenta.`,
      },
      {
        q: "¿Para quién es esto?",
        a: "Para cualquier empresa cuyos clientes pregunten a un asistente de IA antes de comprar: a quién contratar, qué producto elegir, a quién llamar cerca de casa. Si tiene conocimientos reales y competidores que se quedarían encantados con sus clientes, es para usted. La comprobación de 30 segundos muestra si ChatGPT y Perplexity le mencionan.",
      },
      {
        q: "¿Nos traerá tráfico desde ChatGPT?",
        a: "Lo que cuenta es la mención, no el clic. Los asistentes suelen responder en el propio chat: su cliente recibe una lista corta en lugar de diez enlaces y elige de ella. Le metemos en esa lista y contamos cada dos semanas si le mencionan y le enlazan.",
      },
      {
        q: "¿ItGrows es una herramienta para LinkedIn o un servicio de visibilidad en IA?",
        a: "Un servicio de visibilidad en IA (GEO) para empresas. La redacción de publicaciones de LinkedIn y X que quizá conozca es un producto aparte para fundadores y expertos, en itgrows.ai/personal.",
      },
      {
        q: "Uso ItGrows para LinkedIn. ¿Dónde está mi panel?",
        a: "Donde siempre: Iniciar sesión y luego Panel de LinkedIn y X. Nada ha cambiado en sus publicaciones, su plan ni su facturación.",
      },
    ],

    toolsTitle: "Dos comprobaciones rápidas",
    toolsLead: "Descubra qué le deja fuera de la respuesta.",
    quickChecks: [
      { title: "¿ChatGPT le recomienda a usted o a un competidor?", line: "Cinco preguntas que hacen sus clientes, planteadas en directo a ChatGPT y Perplexity, y a quién mencionan en su lugar." },
      { title: "¿Su sitio le cierra la puerta a la IA?", line: "Las páginas de su sitemap frente a robots.txt para GPTBot, ClaudeBot, PerplexityBot y otros." },
    ],
    runIt: "Probar",

    guidesTitle: "Guías sobre visibilidad en IA (en inglés)",
    rankingsTitle: "Nuestros rankings (en inglés)",
    allGuides: "Todas las guías →",
    expertsBlog: "Cómo los asistentes de IA encuentran y mencionan a expertos →",
    // Our English-only pages (26 Nov 2026): /pricing, /business/how-we-measure-ai-visibility, /business/geo-for-apps.
    pricingPage: "Precios en detalle: formas de pago, qué incluye el plan, preguntas (en inglés) →",
    methodPage: "Cómo medimos la visibilidad en IA (en inglés) →",
    appsPage: "GEO para apps, en nuestras propias apps (en inglés) →",
  },

  ru: {
    metaTitle: "ИИ советует ваш бизнес или конкурентов? | ItGrows",
    metaDescription:
      "За 30 секунд узнайте, кого называют ChatGPT и Perplexity, вас или конкурентов. Мы выводим ваш бизнес в ответы ChatGPT, Claude, Gemini и Perplexity.",
    ogTitle: "ИИ советует ваш бизнес или конкурентов?",
    ogDescription: "За 30 секунд узнайте, кого называют ChatGPT и Perplexity, вас или конкурентов. А дальше мы выведем вас в ответы.",

    orgDescription:
      "ItGrows — сервис видимости в ИИ (generative engine optimization, GEO), который добивается, чтобы бизнес называли, когда его клиенты спрашивают ChatGPT, Claude, Gemini и Perplexity: публикует страницы-ответы на собственном сайте компании, делает сайт доступным для ИИ-краулеров и поисковых индексов и раз в две недели заново задаёт вопросы клиентов всем четырём ассистентам.",
    appName: "Проверка видимости в ИИ от ItGrows",
    appDescription:
      "30-секундная проверка того, называют ли ChatGPT и Perplexity компанию, когда спрашивают её клиенты: пять клиентских вопросов, составленных по сайту, с ответами в реальном времени через веб-поиск, с компаниями, которых называют вместо неё, и процитированными сайтами. Один ответ сразу, все пять — после создания аккаунта.",
    serviceName: "ItGrows — видимость в ИИ (GEO)",
    serviceType: "Оптимизация под генеративные системы и публикация контента",
    serviceDescription:
      "Добивается, чтобы компанию называли, когда её клиенты спрашивают ChatGPT, Claude, Gemini и Perplexity: статьи-ответы на собственном домене компании, исправление доступа краулеров и индексации, подготовленные профили на сайтах, которые цитируют ассистенты, и вопросы клиентов, заново заданные всем четырём ассистентам раз в две недели.",
    offerReport: "Подробный отчёт о видимости в ИИ",
    offerAudit: "Аудит видимости в ИИ, разовая оплата",
    offerSprint: "Спринт на 90 дней, два платежа: на старте и на 45-й день",
    offerSupport: "Поддержка после спринта, помесячно, минимум 3 месяца",

    navWhy: "Зачем",
    navHow: "Как работает",
    navPricing: "Цены",
    navTools: "Инструменты",
    navGuides: "Статьи",
    navLinkedIn: "LinkedIn и X",
    checkMySite: "Проверить сайт",

    h1: "ChatGPT уже советует бизнесы вроде вашего. Проверьте, кого он называет: <g>вас или конкурента.</g>",
    heroPlain: (month: string, setup: string) =>
      `Делаем так, чтобы ChatGPT, Claude, Gemini и Perplexity называли ваш бизнес, когда спрашивают ваши клиенты: статьи-ответы на вашем сайте, технические исправления и профили на сайтах, которые цитирует ИИ. ${month} в месяц + ${setup} за настройку.`,

    founder: (from) =>
      `<b>Основатель или эксперт?</b> ItGrows также пишет черновики ваших постов в LinkedIn и X вашим собственным голосом — от ${from}/мес., 14 дней пробного периода.`,
    founderCta: "Посты для LinkedIn и X →",
    openCabinet: "Открыть кабинет",

    talkFirst: "Ещё сомневаетесь? 30 минут с Кириллом, основателем →",
    liPlans: (personal, duo, allIn) =>
      `Гострайтинг для LinkedIn и X: Personal ${personal} · Duo ${duo} · All-in ${allIn} — <link>смотреть тарифы</link>`,

    writeTitle: "Спросите человека, прежде чем начать",
    writeLead: "Ваш сайт, ваша сфера, кого называют вместо вас: спрашивайте о чём угодно. Кирилл, основатель, отвечает в течение дня.",
    // 09.12.2026 rebuild (7_funnel.md): header button, proof line, 3 steps, the 6 questions, the contact block.
    navCheck: "Советует ли меня ChatGPT?",
    heroProof: "Ортопедическая практика в Бонне: ×21,7 показов в ИИ-ответах Google за 28 дней →",
    howKicker: "Как мы добиваемся, чтобы вас называли",
    howH2: "Три шага. Все делаем мы.",
    howSteps: [
      { t: "Находим, кого называют вместо вас.", d: "Задаём 20 вопросов ваших клиентов ChatGPT, Claude, Gemini и Perplexity и читаем каждый ответ: кого называют и какие сайты цитируют." },
      { t: "Чиним сайт и ставим вас туда, где смотрит ИИ.", d: "Открываем сайт для ИИ-роботов, публикуем статьи-ответы на вашем домене и оформляем профили на сайтах, которые цитируют ассистенты. Каждую статью вы видите за 2 дня до публикации." },
      { t: "Каждые две недели спрашиваем заново и дожимаем.", d: "Те же вопросы, счёт против дня 0. Где вас ещё нет, туда следующий рывок." },
    ],
    howCount: "Как мы считаем",
    faqNoBuy: " Купить гарантированное место в ответе ИИ нельзя, и мы его не продаём.",
    faqLegitQ: "Как вы это делаете? Это честно?",
    faqLegitA: "Мы работаем только с тем, что читают ассистенты: ваш сайт, индексы, в которых они ищут, и сайты, которые они цитируют. Никаких фальшивых отзывов, купленных ссылок и доступа к вашему аккаунту ChatGPT. Каждую статью вы одобряете до публикации.",
    faqFastQ: "Как быстро мы увидим результат?",
    faqFastA: "Настройка занимает первые две недели: сайт открыт ИИ-роботам и заведён в индексы, где ищут ассистенты. Дальше каждый месяц выходят новые статьи, а каждые две недели вы видите счёт против дня 0.",
    faqCostQ: "Сколько стоит и как платить?",
    faqCostA: (audit: string, sprint: string, support: string) =>
      `Аудит видимости в ИИ стоит ${audit}, оплата разом вперёд, и цена засчитывается в спринт, если начать его в течение 30 дней. Спринт на 90 дней стоит ${sprint}, двумя платежами: половина на старте, половина на 45-й день. После спринта поддержка стоит ${support} в месяц, минимум 3 месяца. Оплата картой на нашей странице оплаты.`,
    faqWorkQ: "А если не сработает?",
    faqWorkPre: "Тогда следующие 90 дней работы за наш счёт.",
    faqWorkPost: "Считаем по вашим вопросам дня 0, против дня 0.",
    faqClaimQ: "Я заявил свой бизнес в ChatGPT. Разве этого мало?",
    faqClaimA: "Сделать это стоит, но OpenAI пишет, что заявленный профиль не меняет вашу заметность в ChatGPT. Кого советуют, зависит от того, что ассистенты находят о вас в интернете. Этим мы и занимаемся.",
    faqClaimSource: "справка OpenAI",
    faqMore: "Больше вопросов (на английском) →",
    applyOr: "Или запишитесь на 30 минут с Кириллом →",

    faqTitle: "Вопросы",
    faq: ({ sample, audit, sprint, sprintHalf, support }) => [
      {
        q: "Что такое ItGrows?",
        a: "ItGrows добивается, чтобы компанию называли, когда её клиенты спрашивают ИИ-ассистента. Мы задаём ChatGPT, Claude, Gemini и Perplexity вопросы, которые задают эти клиенты, по нескольку раз каждый, и видим, кого называют вместо неё и какие сайты цитируют. Затем делаем работу: открываем сайт для ИИ-краулеров и поисковых индексов, публикуем на собственном домене компании страницы, отвечающие на эти вопросы, и готовим её профили на сайтах, которые цитируют ассистенты. Раз в две недели спрашиваем снова и дожимаем везде, где компании ещё нет.",
      },
      {
        q: "ChatGPT будет нас называть?",
        a: "Это наша работа, и мы за неё отвечаем. Если на 90-й день спринта ИИ-ассистенты называют вас не чаще, чем в день 0, следующие 90 дней работы за наш счёт.* Мы открываем ваш сайт для краулеров ассистентов, заводим ваши страницы в индекс, по которому ищет каждый из них, публикуем на вашем собственном домене ответы, которые они цитируют, и готовим ваши профили на сайтах, на которые они ссылаются. Раз в две недели мы заново задаём вопросы ваших клиентов ChatGPT, Claude, Gemini и Perplexity, показываем подсчёт в сравнении с днём 0 и дожимаем везде, где вас ещё нет. Условия гарантии (на английском): itgrows.ai/terms#growth-guarantee.",
      },
      {
        q: "Что мы теряем, если подождём?",
        a: "Клиентов, которые спрашивают прямо сейчас. 45 % потребителей в США обращаются к ChatGPT и другим ИИ-инструментам за рекомендациями местных компаний — годом раньше таких было 6 % (BrightLocal, 2026). 69 % покупателей B2B-софта выбрали не того поставщика, которого планировали, потому что его посоветовал чат-бот (G2, март 2026). Каждый ответ называет несколько компаний. Если вас среди них нет, клиент уходит к тем, кто есть.",
      },
      {
        q: "Как мы поймём, что это работает?",
        a: "Вы видите это раз в две недели. Те же вопросы, что задают ваши клиенты, уходят в ChatGPT, Claude, Gemini и Perplexity, по нескольку раз каждый, и мы считаем в сравнении с днём 0 ответы, в которых называют вас, и сайты, которые они цитируют. В блогах, которые хостим мы, лог сервера показывает ещё и то, как ИИ-краулеры забирают ваши страницы, а ассистенты подтягивают конкретные статьи в ответы в реальном времени: ChatGPT-User и Perplexity-User появляются только посреди разговора.",
      },
      {
        q: "Как быстро мы начнём?",
        a: "Настройка проходит в первые две недели: ваш сайт открыт для ИИ-краулеров и настроен в индексах, по которым ищут ассистенты. Дальше каждый месяц выходят новые статьи, а раз в две недели вы видите подсчёт в сравнении с днём 0. Ассистенты прямо сейчас определяются, кого называть в вашей сфере. Каждый месяц ожидания эти места достаются кому-то другому.",
      },
      {
        q: "Чем это отличается от SEO-агентства?",
        a: "SEO-агентство гонится за позициями в одном индексе. В ChatGPT ваш клиент не видит позиций: он читает один ответ, в котором названы несколько компаний. Каждый ассистент ищет по своему индексу (Bing, Brave, Google или собственному), поэтому мы работаем со всеми четырьмя и считаем упоминания, а не позиции. И мы делаем работу, а не советуем: если исправление требует вашего разработчика, мы передаём ему точные строки и проверяем, что всё сработало.",
      },
      {
        q: "Это не ИИ-спам в блоге на моём домене?",
        a: "Нет. Каждая статья готовится через живой поиск, каждый источник мы читаем, прежде чем процитировать, а редакторская вычитка сверяет каждое утверждение с вашими фактами. Позиции задаёте вы, и каждую статью вы видите за 2 дня до публикации: отредактируйте или остановите. Не выходит ничего, под чем вы не подписались бы своим именем.",
      },
      {
        q: "Вы даёте инструкцию, чтобы мы всё сделали сами, или делаете работу?",
        a: "Работу делаем мы. Подробный отчёт показывает, где вы находитесь во всех четырёх ассистентах и кого называют вместо вас; аудит видимости в ИИ добавляет, почему так, и план на 90 дней, чтобы называли вас. В спринте на 90 дней мы его выполняем: страницы-ответы на вашем домене, исправление доступа краулеров и индексации, ваши профили на сайтах, которые цитируют ассистенты, и замеры на 0-й, 45-й и 90-й день. От вас — одобрять статьи и дать те немногие доступы, которые можете дать только вы.",
      },
      {
        q: "С какими ассистентами вы работаете?",
        a: "ChatGPT, Claude, Gemini и Perplexity. Мы спрашиваем каждого через его собственный API с включённым веб-поиском — так же, как ответы получают ваши клиенты. В аудите и спринте каждый вопрос задаётся три раза, потому что ответы меняются; подробный отчёт задаёт каждый вопрос один раз.",
      },
      {
        q: "Сколько стоит подробный отчёт?",
        a: `Полный отчёт входит в аккаунт, один сайт на аккаунт. Быстрая проверка на этой странице занимает около 30 секунд: 5 вопросов к ChatGPT и Perplexity; один ответ вы видите сразу, все пять — когда создадите аккаунт. С аккаунтом мы также составим подробный отчёт по вашему сайту — 20 вопросов к ChatGPT, Claude, Gemini и Perplexity — и в нём открыто всё: каждый ответ, все, кого называют вместо вас, сайты, которые цитируют ассистенты, и наш план действий, чтобы называли вас. Настоящий отчёт (на английском): itgrows.ai${sample}.`,
      },
      {
        q: "Сколько это стоит?",
        a: `Три ступени. Аудит видимости в ИИ, ${audit} разово: 240 ответов (20 вопросов × 4 ассистента × 3 захода), кого называют вместо вас и почему, план на 90 дней и разбор на 30 минут; цена засчитывается в спринт, если начать его в течение 30 дней. Спринт на 90 дней, ${sprint}: настройка и правки сайта, до 12 статей в месяц, профили на сайтах, которые цитирует ИИ, замеры на 0-й, 45-й и 90-й день и отчёт; ${sprintHalf} на старте и ${sprintHalf} на 45-й день. Поддержка после спринта, ${support} в месяц, минимум 3 месяца. Подробный отчёт входит в аккаунт.`,
      },
      {
        q: "Для кого это?",
        a: "Для любого бизнеса, клиенты которого спрашивают ИИ-ассистента перед покупкой: кого нанять, какой продукт выбрать, кому позвонить поблизости. Если у вас настоящая экспертиза и конкуренты, которые с радостью заберут ваших клиентов, — это для вас. Проверка за 30 секунд покажет, называют ли вас ChatGPT и Perplexity.",
      },
      {
        q: "Принесёт ли это нам трафик из ChatGPT?",
        a: "Главное — упоминание, а не клик. Ассистенты обычно отвечают прямо в чате: вместо десяти ссылок ваш клиент получает короткий список и выбирает из него. Мы вносим вас в этот список и раз в две недели считаем, называют ли вас и ставят ли на вас ссылку.",
      },
      {
        q: "ItGrows — это инструмент для LinkedIn или сервис видимости в ИИ?",
        a: "Сервис видимости в ИИ (GEO) для бизнеса. Черновики постов для LinkedIn и X, которые вы могли видеть, — отдельный продукт для основателей и экспертов на itgrows.ai/personal.",
      },
      {
        q: "Я пользуюсь ItGrows для LinkedIn. Где мой кабинет?",
        a: "Там же, где и был: «Войти», затем «Кабинет LinkedIn и X». Для ваших постов, тарифа и оплаты ничего не изменилось.",
      },
    ],

    toolsTitle: "Две быстрые проверки",
    toolsLead: "Узнайте, что не пускает вас в ответ.",
    quickChecks: [
      { title: "Кого рекомендует ChatGPT — вас или конкурента?", line: "Пять вопросов ваших клиентов — вживую в ChatGPT и Perplexity, и кого называют вместо вас." },
      { title: "Не закрыт ли ваш сайт для ИИ?", line: "Сверка страниц из вашего sitemap с robots.txt для GPTBot, ClaudeBot, PerplexityBot и других." },
    ],
    runIt: "Запустить",

    guidesTitle: "Руководства по видимости в ИИ (на английском)",
    rankingsTitle: "Наши рейтинги (на английском)",
    allGuides: "Все руководства →",
    expertsBlog: "Как ИИ-ассистенты находят и называют экспертов →",
    // Our English-only pages (26 Nov 2026): /pricing, /business/how-we-measure-ai-visibility, /business/geo-for-apps.
    pricingPage: "Цены подробно: способы оплаты, что входит в план, вопросы (на английском) →",
    methodPage: "Как мы измеряем видимость в ИИ (на английском) →",
    appsPage: "GEO для приложений на наших приложениях (на английском) →",
  },
})
