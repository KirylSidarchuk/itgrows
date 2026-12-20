import type { Metadata } from "next"
import Link from "next/link"
import Stripe from "stripe"
import { t } from "@/lib/i18n/messages"
import payWelcome from "@/lib/i18n/messages/payWelcome"
import { DEFAULT } from "@/lib/i18n/config"
import { directDomain, directEmail, directLocale, directSignInUrl, directState, isPro, websiteTyped } from "@/lib/geo-direct"
import { callUrl } from "@/lib/booking"

// Where Stripe sends a buyer after a fixed payment link (app/pay/[plan]/route.ts success_url:
// /business/welcome?cs={CHECKOUT_SESSION_ID}&lang=<page language>). 07.12.2026, Kiryl: what happens after
// payment must be clear. The page reads the Checkout session on the server: paid, still clearing or not
// paid; the email (the account, lib/geo-direct.ts) and the website; and whether the plan is on yet. The
// webhook usually comes within seconds: until it has, and for 15 minutes after it took the payment, the page
// says "a minute" and reloads itself; after that, or when lib/geo-direct.ts left the payment with Kiryl, it
// says Kiryl writes within one business day. The account and its sign-in button show only once the plan is
// on (before that there may be no account). Then what happens next, in the words of
// lib/i18n/messages/payWelcome.ts, the same as the email (Pro: no list, Kiryl sets it up). Without a valid
// session it shows only the next steps, nothing personal. Not indexed.

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Payment received · ItGrows", robots: { index: false, follow: false } }

const SESSION = /^cs_(live|test)_[A-Za-z0-9]{10,200}$/

async function load(cs: string | undefined): Promise<Stripe.Checkout.Session | null> {
  if (!cs || !SESSION.test(cs) || !process.env.STRIPE_SECRET_KEY) return null
  try {
    const s = await new Stripe(process.env.STRIPE_SECRET_KEY).checkout.sessions.retrieve(cs)
    return s.metadata?.plan === "geo_direct" || s.metadata?.plan === "geo_ladder" ? s : null
  } catch {
    return null
  }
}

export default async function Welcome({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = await searchParams
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)
  const session = await load(one(q.cs))
  const locale = directLocale(session?.metadata?.lang ?? one(q.lang))
  const m = t(locale, payWelcome)
  const pricing = `${locale === DEFAULT ? "" : `/${locale}`}/#geo-pricing`

  if (session && session.status !== "complete") {
    return (
      <Shell lang={locale}>
        <h1 className="text-2xl sm:text-3xl font-extrabold">{m.notPaidTitle}</h1>
        <p className="mt-3 text-slate-600">{m.notPaidLead}</p>
        <a href={pricing} className="inline-block mt-6 font-semibold text-violet-700 hover:underline">
          {m.backToPricing}
        </a>
      </Shell>
    )
  }
  if (session && session.payment_status === "unpaid") {
    return (
      <Shell lang={locale}>
        <h1 className="text-2xl sm:text-3xl font-extrabold">{m.processingTitle}</h1>
        <p className="mt-3 text-slate-700">{m.processingLead}</p>
        <p className="mt-6 text-sm text-slate-600">{m.pageQuestions}</p>
      </Shell>
    )
  }

  // The ladder (21 Dec 2026): no account opens by itself; Kiryl writes within one business day.
  if (session && session.metadata?.plan === "geo_ladder") {
    return (
      <Shell lang={locale}>
        <h1 className="text-2xl sm:text-3xl font-extrabold">{m.title}</h1>
        <p className="mt-3 text-lg text-slate-700">{m.ladderLead}</p>
        <a href={callUrl("paid")} target="_blank" rel="noopener" className="inline-block mt-6 font-semibold text-violet-700 hover:underline">
          {m.call}
        </a>
        <p className="mt-6 text-sm text-slate-600">{m.pageQuestions}</p>
        <p className="mt-2 text-xs text-slate-500">{m.charge}</p>
      </Shell>
    )
  }

  const email = session ? directEmail(session) : ""
  const domain = session ? directDomain(session) : null
  const site = session ? (domain ?? (websiteTyped(session) || m.yourSite)) : ""
  const pro = session ? isPro(session) : false
  const s = session ? await directState(session) : null
  // Waiting for the webhook: no payment recorded yet, or recorded less than 15 minutes ago.
  const waiting = s?.state === "pending" && (s.minutesSincePaid === null || s.minutesSincePaid < 15)

  return (
    <Shell lang={locale}>
      {waiting ? <meta httpEquiv="refresh" content="10" /> : null}
      <h1 className="text-2xl sm:text-3xl font-extrabold">{m.title}</h1>
      {session && s ? (
        <p className="mt-3 text-lg text-slate-700">
          {s.state === "active" ? m.activeLead(site) : waiting ? m.pendingLead(site) : m.manualLead(site)}
        </p>
      ) : (
        <p className="mt-3 text-slate-600">{m.unknownLead}</p>
      )}
      {s?.state === "active" && email && domain ? (
        <div className="mt-6 rounded-xl border border-violet-200 bg-violet-50 p-5">
          <p className="text-slate-800">{m.account(email)}</p>
          <a href={directSignInUrl(locale, domain)} className="inline-block mt-4 rounded-xl bg-violet-700 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-800">
            {m.open}
          </a>
        </div>
      ) : null}
      {pro ? null : (
        <>
          <h2 className="mt-8 font-bold text-lg">{m.nextHead}</h2>
          <ol className="mt-3 space-y-3 list-decimal pl-5 text-slate-700 leading-relaxed">
            {m.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </>
      )}
      <a href={callUrl("paid")} target="_blank" rel="noopener" className="inline-block mt-6 font-semibold text-violet-700 hover:underline">
        {m.call}
      </a>
      <p className="mt-6 text-sm text-slate-600">{m.pageQuestions}</p>
      <p className="mt-2 text-xs text-slate-500">{m.charge}</p>
    </Shell>
  )
}

function Shell({ lang, children }: { lang: string; children: React.ReactNode }) {
  return (
    <main lang={lang} className="min-h-screen bg-[#faf9f7] text-[#1b1916] px-4 py-10 sm:py-16">
      <div className="mx-auto max-w-2xl">
        <Link href="/" className="font-extrabold text-lg tracking-tight">
          ItGrows<span className="text-violet-600">.ai</span>
        </Link>
        <div className="mt-8 rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm">{children}</div>
      </div>
    </main>
  )
}
