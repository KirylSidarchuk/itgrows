import Stripe from "stripe"
import { db } from "@/lib/db"
import { users } from "@/lib/db/schema"
import { sql } from "drizzle-orm"
import { Resend } from "resend"
import { GEO_PLAN, geoPlanCheckoutCompleted, geoPlanPaidBefore, normaliseDomain, notifyOwner } from "@/lib/geo-business"
import { ONE_PRICE_MONTH } from "@/lib/geo-pricing"
import { DEFAULT, LOCALES, type Locale } from "@/lib/i18n/config"
import { t } from "@/lib/i18n/messages"
import payWelcome from "@/lib/i18n/messages/payWelcome"
import { callUrl } from "@/lib/booking"

// A payment through a fixed payment link (/pay/998, /pay/1497: the pricing card of "/", llms.txt, the agent
// tools; app/pay/[plan]/route.ts, metadata plan "geo_direct") turned into an ordinary cabinet plan, so the
// buyer gets what a buyer on the cabinet's plan page gets (07.12.2026, Kiryl: what happens after payment
// must be clear, and it must work). Until then a paid link only pinged Telegram, the buyer had no account
// and the plan waited for activate_client.py, which is made for invoice clients (no Cancel or card in the
// cabinet, and Stripe's later events reached nothing).
//
// What happens, once Stripe says the checkout is paid (webhook checkout.session.completed, or
// checkout.session.async_payment_succeeded for a method that clears later):
//   1. the account of the email the buyer paid with, created if there is none (source "pay_link", no
//      password: /login signs it in by a code; onboarding_email_sent_at set, so the LinkedIn/X product's
//      onboarding email never goes to it);
//   2. the subscription's metadata in Stripe becomes the cabinet plan's (plan geo_business, userId, domain,
//      interval, setup, the one price): from then on every event of it goes through the GEO handlers of the
//      webhook (plan sync, cancel, failed payment), never the LinkedIn/X ones;
//   3. only after that, the Checkout's Stripe customer goes onto the account (Cancel plan, Manage
//      subscription and account deletion find GEO subscriptions by it);
//   4. geoPlanCheckoutCompleted, as for a cabinet checkout: the VM follows the site and queues its day-0
//      report, the follow becomes paid, Telegram "GEO оплачен"; the webhook then sends "What we need from
//      you to start" (app/api/geo/launch/_mail.ts).
// The buyer gets one email in the language of the page they paid from: payment received, the account and
// how to sign in, what happens next (lib/i18n/messages/payWelcome.ts). The page Stripe sends them back to
// says the same (app/business/welcome/page.tsx).
//
// Anything unusual stays with Kiryl, with the reason in Telegram and nothing written that could charge or
// open anything: Pro (the cabinet has no Pro tier: its price would carry over to the account's next sites),
// no email, no readable website, the site already on a plan or paid through another link in the last two
// days (a second payment), nothing charged (a 100% code). The buyer is then told Kiryl writes within one
// business day, and nothing about signing in. A payment still clearing (payment_status "unpaid") only
// reaches Kiryl; the steps run when Stripe says it cleared (async_payment_succeeded). Once the cause is
// fixed the same steps run by hand: POST /api/geo/direct/activate {session, domain?, second?, free?} with
// the VM's token. An account that already has another Stripe customer is fine: the subscription stays on
// the Checkout's customer, and Cancel plan, Manage subscription and account deletion find it by the
// account's id (lib/geo-business.ts geoSubscriptionsOfUser).

type Row = Record<string, unknown>
const rows = (r: unknown): Row[] => (Array.isArray(r) ? (r as Row[]) : ((r as { rows?: Row[] }).rows ?? []))

const OWNER = "kiryl.sidarchuk@gmail.com"
const BASE = "https://www.itgrows.ai"

/** The language the buyer paid in: the pricing card passes its page's (?lang= on /pay, metadata.lang). */
export function directLocale(v: unknown): Locale {
  return (LOCALES as readonly string[]).includes(String(v)) ? (v as Locale) : DEFAULT
}

/** What the buyer typed into Checkout's "Your website" field (custom field "website"), as typed. */
export function websiteTyped(session: Stripe.Checkout.Session): string {
  return (session.custom_fields?.find((f) => f.key === "website")?.text?.value ?? "").trim()
}

/** The site bought for: the field, else the site the link carried (?site=). */
export function directDomain(session: Stripe.Checkout.Session): string | null {
  return normaliseDomain(websiteTyped(session)) ?? normaliseDomain(session.metadata?.domain) ?? null
}

export function directEmail(session: Stripe.Checkout.Session): string {
  return (session.customer_details?.email ?? session.customer_email ?? "").trim().toLowerCase()
}

export const isPro = (session: Stripe.Checkout.Session) => session.metadata?.tier === "pro"

/** Where the account opens: the GEO sign-in (a code by email), on to the plan page of the site. */
export function directSignInUrl(locale: Locale, domain: string): string {
  const prefix = locale === DEFAULT ? "" : `/${locale}`
  return `${BASE}${prefix}/login?callbackUrl=${encodeURIComponent(`/business/dashboard/plan?site=${domain}`)}`
}

/** A Telegram line that never holds the webhook up for long (the webhook has 60 s; sendOwner has no timeout). */
async function tell(text: string) {
  await Promise.race([notifyOwner(text).catch(() => {}), new Promise((r) => setTimeout(r, 5000))])
}

/** Records an event for a checkout once; false if it was already there (Stripe sends events again). */
async function once(event: string, session: string, props: Record<string, unknown>, userId: string | null = null) {
  try {
    const seen = rows(await db.execute(sql`SELECT 1 FROM analytics_events WHERE event = ${event} AND props->>'session' = ${session} LIMIT 1`))
    if (seen.length) return false
    await db.execute(sql`INSERT INTO analytics_events (user_id, event, path, props)
      VALUES (${userId}, ${event}, '/stripe/webhook', ${JSON.stringify({ ...props, session })}::jsonb)`)
  } catch {
    // Analytics never blocks the webhook; a second message is the lesser harm.
  }
  return true
}

async function recorded(event: string, session: string): Promise<Date | null> {
  const [r] = rows(
    await db
      .execute(sql`SELECT created_at FROM analytics_events WHERE event = ${event} AND props->>'session' = ${session} ORDER BY created_at LIMIT 1`)
      .catch(() => [])
  )
  return r?.created_at ? new Date(String(r.created_at)) : null
}

export type DirectResult =
  | { ok: true; userId: string; domain: string; email: string; created: boolean; sub: Stripe.Subscription; warn?: string }
  | { ok: false; reason: string; domain: string | null; email: string; hold?: boolean }

/** Steps 1–3 above. Nothing is written before every check has passed; Stripe is changed before the
 *  customer goes onto the account, so no event of a subscription still marked "geo_direct" can reach the
 *  LinkedIn/X code through it (the webhook also stops those itself). `opts` are the hand path's. */
export async function activateGeoDirect(
  stripe: Stripe,
  session: Stripe.Checkout.Session,
  sub: Stripe.Subscription,
  opts: { domain?: string | null; second?: boolean; free?: boolean } = {},
): Promise<DirectResult> {
  const email = directEmail(session)
  const domain = normaliseDomain(opts.domain) ?? directDomain(session)
  if (session.payment_status === "unpaid")
    return { ok: false, reason: "оплата ещё проходит проверку банка, подключу, когда Stripe скажет", domain, email, hold: true }
  if (session.payment_status !== "paid" && !opts.free)
    return { ok: false, reason: `ничего не списано (${session.payment_status}, промокод 100%?): подключить можно с "free": true`, domain, email }
  if (isPro(session) || sub.metadata?.tier === "pro") return { ok: false, reason: "Pro: в кабинете нет тарифа Pro, подключить руками", domain, email }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, reason: "в Stripe нет почты покупателя", domain, email }
  if (!domain) return { ok: false, reason: "сайт из поля Checkout не прочитался", domain, email }
  const customer = typeof session.customer === "string" ? session.customer : session.customer?.id
  if (!customer) return { ok: false, reason: "у оплаты нет клиента Stripe", domain, email }

  // A second payment for the site: already on a plan under any account, or another link's payment for it in
  // the last two days (its plan may not be on yet: following the site takes up to a minute).
  const [taken] = rows(
    await db.execute(sql`
      SELECT
        EXISTS (SELECT 1 FROM geo_follows f JOIN geo_sites s ON s.id = f.site_id WHERE s.domain = ${domain} AND f.plan = 'paid') AS paid,
        EXISTS (SELECT 1 FROM analytics_events e WHERE e.event = 'geo_direct_paid' AND e.props->>'domain' = ${domain}
                AND e.props->>'session' <> ${session.id} AND e.created_at > now() - interval '2 days'
                AND NOT EXISTS (SELECT 1 FROM analytics_events x WHERE x.event = 'geo_direct_failed' AND x.props->>'session' = e.props->>'session')) AS twice`)
  )
  if (taken?.paid === true && !opts.second)
    return { ok: false, reason: `на этот сайт уже есть оплаченный план: вторая оплата, одну вернуть или отменить (если так и надо: "second": true)`, domain, email }
  if (taken?.twice === true && !opts.second)
    return { ok: false, reason: `за этот сайт уже платили по ссылке за последние 2 дня: похоже на вторую оплату (если первую вернули: "second": true)`, domain, email }

  const find = async () =>
    (
      await db
        .select({ id: users.id, stripeCustomerId: users.stripeCustomerId })
        .from(users)
        .where(sql`lower(${users.email}) = ${email}`)
        .limit(1)
    )[0]
  let user = await find()

  let created = false
  if (!user) {
    const name = session.customer_details?.name?.trim() || email.split("@")[0]
    const [made] = await db
      .insert(users)
      .values({ email, name, plan: "starter", source: "pay_link", onboardingEmailSentAt: new Date() })
      .onConflictDoNothing({ target: users.email })
      .returning({ id: users.id, stripeCustomerId: users.stripeCustomerId })
    if (made) {
      user = made
      created = true
      await db
        .execute(sql`INSERT INTO analytics_events (user_id, event, path, props)
          VALUES (${made.id}, 'signup', '/stripe/webhook', ${JSON.stringify({ via: "pay_link", domain, session: session.id })}::jsonb)`)
        .catch(() => {})
    } else user = await find()
  }
  if (!user) return { ok: false, reason: "аккаунт не создался", domain, email }
  const userId = String(user.id)

  const interval = sub.metadata?.interval ?? session.metadata?.interval ?? "month"
  const setup = sub.metadata?.setup ?? session.metadata?.setup ?? "1"
  const setupAgain = setup === "1" && (await geoPlanPaidBefore(stripe, userId, customer, domain).catch(() => false))
  const updated = await stripe.subscriptions.update(sub.id, {
    metadata: {
      plan: GEO_PLAN,
      userId,
      domain,
      interval,
      setup,
      month_cents: String(ONE_PRICE_MONTH),
      variant: "none",
      reward: "none",
      via: "pay_link",
    },
  })
  const warns = [
    await linkCustomer(userId, customer),
    setupAgain ? "у этого сайта план уже был раньше, а запуск списан снова: вернуть сумму запуска" : undefined,
  ].filter(Boolean)
  return { ok: true, userId, domain, email, created, sub: updated, warn: warns.length ? warns.join("; ") : undefined }
}

/** Step 3: the Checkout's customer onto the account, if it has none. When the account already has another,
 *  the subscription stays on the Checkout's: Cancel plan, Manage subscription and account deletion find it by
 *  the account's id (geoSubscriptionsOfUser, Stripe search, up to a minute behind). Said to Kiryl. */
async function linkCustomer(userId: string, customer: string): Promise<string | undefined> {
  const done = rows(
    await db.execute(sql`UPDATE users SET stripe_customer_id = ${customer}
                         WHERE id = ${userId} AND (stripe_customer_id IS NULL OR stripe_customer_id = ${customer}) RETURNING id`)
  )
  if (done.length) return undefined
  return "подписка на другом клиенте Stripe, чем у аккаунта: отмену и удаление аккаунта код найдёт поиском Stripe"
}

/** The buyer's first name for "Hi …", or nothing when the name on the card is not one ("Dr.", a company). */
function firstName(session: Stripe.Checkout.Session): string {
  const w = (session.customer_details?.name ?? "").trim().split(/\s+/)[0] ?? ""
  return /^\p{Lu}\p{Ll}{1,30}$/u.test(w) ? w : ""
}

/** The email to the buyer: payment received, the account (only when it is really open), what happens next.
 *  Never throws. */
async function sendWelcome(session: Stripe.Checkout.Session, domain: string | null, state: "active" | "manual") {
  const email = directEmail(session)
  if (!email) return false
  const locale = directLocale(session.metadata?.lang)
  const m = t(locale, payWelcome)
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
  const site = domain ?? (websiteTyped(session) || m.yourSite)
  const p = (s: string, extra = "") => `<p style="color: #374151; line-height: 1.6; ${extra}">${s}</p>`
  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background: linear-gradient(135deg, #7c3aed, #a855f7); padding: 24px 32px; border-radius: 12px 12px 0 0;">
        <h1 style="color: white; margin: 0; font-size: 20px;">${esc(m.title)}</h1>
      </div>
      <div style="padding: 32px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 12px 12px;">
        ${p(esc(m.emailHi(firstName(session))))}
        ${p(esc(m.emailThanks(site)))}
        ${
          state === "active" && domain
            ? `${p(esc(m.account(email)))}
        <a href="${esc(directSignInUrl(locale, domain))}" style="display: inline-block; background: #7c3aed; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600;">${esc(m.open)}</a>`
            : p(esc(m.manualLead(site)))
        }
        ${
          isPro(session)
            ? ""
            : `<p style="color: #111827; font-weight: 600; margin-top: 28px;">${esc(m.nextHead)}</p>
        <ol style="color: #374151; line-height: 1.6; padding-left: 20px;">${m.steps.map((s) => `<li style="margin: 6px 0;">${esc(s)}</li>`).join("")}</ol>`
        }
        ${p(`<a href="${esc(callUrl("paid_email"))}" style="color: #7c3aed; font-weight: 600;">${esc(m.call)}</a>`)}
        ${p(esc(m.emailQuestions), "font-weight: 600;")}
        <p style="color: #9ca3af; font-size: 12px; margin-top: 32px;">${esc(m.charge)}<br>ItGrows.ai</p>
      </div>
    </div>`
  try {
    const { error } = await new Resend(process.env.RESEND_API_KEY).emails.send({
      from: "ItGrows.ai <noreply@itgrows.ai>",
      to: email,
      replyTo: OWNER,
      subject: m.emailSubject,
      html,
    })
    if (error) console.error("[geo-direct] welcome email", error.message)
    return !error
  } catch (e) {
    console.error("[geo-direct] welcome email", e instanceof Error ? e.message : e)
    return false
  }
}

/** checkout.session.completed (or async_payment_succeeded) of a fixed-link subscription. Returns the account
 *  and site when the plan is on, for the webhook to send "What we need from you to start"; null when it stays
 *  with Kiryl or waits for the money. Each message goes once per checkout; the steps themselves run again on
 *  a repeated event while the subscription is still the link's (a run cut off before Stripe was changed).
 *  Throws only from geoPlanCheckoutCompleted (the VM slow while following the site): Stripe then sends the
 *  event again, and by then the subscription is the cabinet plan's, so the webhook's geo_business branch
 *  finishes it. */
export async function geoDirectPaid(
  stripe: Stripe,
  session: Stripe.Checkout.Session,
  sub: Stripe.Subscription,
  event: string,
): Promise<{ userId: string; domain: string } | null> {
  const email = directEmail(session)
  const typed = websiteTyped(session)
  const domain = directDomain(session)
  const amount = `${((session.amount_total ?? 0) / 100).toFixed(2)} ${(session.currency ?? "usd").toUpperCase()}`
  if (await once("geo_direct_paid", session.id, { link: session.metadata?.link ?? null, domain, typed: typed.slice(0, 120), amount }))
    await tell(
      `💳 ОПЛАТА GEO по ссылке /pay/${session.metadata?.link ?? "?"}: ${amount} (${session.payment_status})\n👤 ${email} ${session.customer_details?.name ?? ""}\n🌐 ${
        domain ?? `сайт не прочитан${typed ? ` («${typed.slice(0, 80)}»)` : ""}`
      }`
    )
  // Already left with Kiryl: a repeated event changes nothing.
  if (await recorded("geo_direct_manual", session.id)) return null
  let r: DirectResult
  try {
    r = await activateGeoDirect(stripe, session, sub)
  } catch (e) {
    r = { ok: false, reason: `ошибка: ${e instanceof Error ? e.message.slice(0, 200) : String(e)}`, domain, email }
  }
  if (!r.ok && r.hold) {
    if (await once("geo_direct_hold", session.id, { status: session.payment_status }))
      await tell(`⏳ GEO по ссылке: ${r.reason}.\n👤 ${email}\n🌐 ${domain ?? "?"}`)
    return null
  }
  const sent = (await once("geo_direct_welcome", session.id, { state: r.ok ? "active" : "manual" }))
    ? await sendWelcome(session, r.domain, r.ok ? "active" : "manual")
    : null
  const mail = sent === null ? "" : `\nКлиенту ${sent ? "ушло" : "НЕ ушло"} письмо «оплата получена${r.ok ? ", что дальше" : ", Кирилл напишет в течение рабочего дня"}».`
  if (!r.ok) {
    if (await once("geo_direct_manual", session.id, { reason: r.reason, domain: r.domain }))
      await tell(
        `⚠️ Сам не подключил: ${r.reason}.${mail}\nКогда причина ясна: POST /api/geo/direct/activate {"session":"${session.id}","domain":"<сайт>"} с токеном VM. Pro и вторую оплату только руками.`
      )
    return null
  }
  if (await once("geo_direct_activated", session.id, { domain: r.domain }, r.userId))
    await tell(
      `✅ Подключил сам: аккаунт ${r.email}${r.created ? " (новый)" : " (уже был)"}, сайт ${r.domain}; подписка ${r.sub.id} теперь кабинетная.${mail}${
        r.warn ? `\n⚠️ ${r.warn}` : ""
      }`
    )
  await geoPlanCheckoutCompleted(session, r.sub, event)
  return { userId: r.userId, domain: r.domain }
}

/** The hand path (POST /api/geo/direct/activate): the same steps for a checkout that stayed with Kiryl, once
 *  its cause is fixed (the website given by hand; second: a second payment meant; free: nothing charged, meant). A checkout whose subscription
 *  is already the cabinet plan's (a run cut off after Stripe was changed) is finished: the customer onto the
 *  account, geoPlanCheckoutCompleted. No email to the buyer: the first one already went. */
export async function activateGeoDirectByHand(sessionId: string, domain: string | null, opts: { second?: boolean; free?: boolean } = {}) {
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!)
  const session = await stripe.checkout.sessions.retrieve(sessionId)
  if (session.metadata?.plan !== "geo_direct") return { error: "not_a_pay_link_checkout" }
  if (!session.subscription) return { error: "no_subscription" }
  const sub = await stripe.subscriptions.retrieve(typeof session.subscription === "string" ? session.subscription : session.subscription.id)
  if (sub.metadata?.plan === GEO_PLAN && sub.metadata.userId && sub.metadata.domain) {
    const customer = typeof sub.customer === "string" ? sub.customer : sub.customer.id
    const warn = await linkCustomer(sub.metadata.userId, customer)
    await geoPlanCheckoutCompleted(session, sub, "hand")
    return { ok: true as const, userId: sub.metadata.userId, domain: sub.metadata.domain, finished: true, warn: warn ?? null }
  }
  const r = await activateGeoDirect(stripe, session, sub, { domain, ...opts })
  if (!r.ok) return { error: r.reason }
  await geoPlanCheckoutCompleted(session, r.sub, "hand")
  return { ok: true as const, userId: r.userId, domain: r.domain, email: r.email, created: r.created, warn: r.warn ?? null }
}

/** For the page after payment: whether the plan bought by a checkout is on, still being switched on (and for
 *  how long since the payment reached us), or left with Kiryl. */
export async function directState(
  session: Stripe.Checkout.Session,
): Promise<{ state: "active" | "pending" | "manual"; minutesSincePaid: number | null }> {
  // The moment the webhook took the payment; for one that cleared later, the moment it cleared (the email went).
  const held = await recorded("geo_direct_hold", session.id)
  const paidAt = held ? await recorded("geo_direct_welcome", session.id) : await recorded("geo_direct_paid", session.id)
  const minutesSincePaid = paidAt ? (Date.now() - paidAt.getTime()) / 60000 : null
  const email = directEmail(session)
  const domain = directDomain(session)
  if (email && domain) {
    const [paid] = rows(
      await db
        .execute(sql`SELECT 1 FROM geo_follows f JOIN geo_sites s ON s.id = f.site_id JOIN users u ON u.id::text = f.user_id::text
                     WHERE lower(u.email) = ${email} AND s.domain = ${domain} AND f.plan = 'paid' LIMIT 1`)
        .catch((e) => {
          console.error("[geo-direct] state", e instanceof Error ? e.message : e)
          return []
        })
    )
    if (paid) return { state: "active", minutesSincePaid }
  }
  if (await recorded("geo_direct_manual", session.id)) return { state: "manual", minutesSincePaid }
  return { state: "pending", minutesSincePaid }
}

/** checkout.session.async_payment_failed of a fixed link: the bank refused a payment that was clearing. The
 *  session is marked, so a new payment for the site is not taken for a second one; Kiryl is told. */
export async function geoDirectFailed(session: Stripe.Checkout.Session) {
  if (await once("geo_direct_failed", session.id, { domain: directDomain(session) }))
    await tell(`❌ GEO по ссылке /pay/${session.metadata?.link ?? "?"}: платёж не прошёл после проверки банком.\n👤 ${directEmail(session)}\n🌐 ${directDomain(session) ?? "?"}`)
}
