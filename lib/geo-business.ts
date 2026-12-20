import Stripe from "stripe"
import { db } from "@/lib/db"
import { users } from "@/lib/db/schema"
import { eq, sql, type SQL } from "drizzle-orm"
import { GEO_PRICES, GEO_RECURRING, LADDER, LADDER_LINKS, ONE_PRICE_MONTH, geoPrices, usd, type GeoInterval, type GeoPriceKind, type GeoPrices, type LadderStep } from "@/lib/geo-pricing"
import { variantLine } from "@/lib/geo-price-test"
import { REWARD_RU, isWheelReward, monthsLater, rewardTerms, type WheelReward } from "@/lib/geo-promo"
import { geoCheck, type PublicRun } from "@/lib/geo-check"
import { sendOwner } from "@/lib/telegram"

// ItGrows for Business — AI visibility. One thing is sold, kept apart from the LinkedIn/X plans on
// purpose: it never touches users.subscriptionPlan or users.subscriptionStatus (those gate the
// LinkedIn/X cabinet). Prices and terms live in lib/geo-pricing.ts.
//
// - The plan (plan "geo_business"), by the month (plus the one-time setup), 3 months upfront or a year: a paying
//   customer is a geo_follows row with plan = 'paid' and plan_interval for the site they bought it for.
//   A site bought on the plan page before it was followed is followed here once paid (followPaidSite).
// - The detailed report is free since 27 Oct 2026 (one per account and connection, lib/geo-pricing.ts).
//   Until then it was sold once per site (plan "geo_research", geo_follows.research_paid_at); a
//   checkout of it opened before that still lands in the webhook and is honoured (unlockGeoResearch),
//   but no new one is opened (/api/geo/research-checkout answers 410).
//
// The one price's Stripe prices are found by their lookup keys and created on first use; a price of
// the price test (lib/geo-pricing.ts PRICE_TEST) is charged inline (price_data) under the same
// products, so it needs no Stripe price of its own (geoLineItems). A launch reward of the wheel
// (lib/geo-promo.ts) changes the first payment (geoCheckoutPlan); the webhook marks it used.

export const GEO_PLAN = "geo_business"
export const GEO_RESEARCH = "geo_research"

export const GEO_INTERVALS: GeoInterval[] = ["month", "quarter", "year"]
export const isGeoInterval = (v: unknown): v is GeoInterval => GEO_INTERVALS.includes(v as GeoInterval)

type Row = Record<string, unknown>
const rows = (r: unknown): Row[] => (Array.isArray(r) ? (r as Row[]) : ((r as { rows?: Row[] }).rows ?? []))

export function stripeClient() {
  const key = process.env.STRIPE_SECRET_KEY
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set")
  return new Stripe(key)
}

/** The site's domain the way the VM stores it (geo_check/core.py normalise_domain), so what a user
 *  types here matches geo_sites.domain: lower case, no scheme, path, port or leading "www.". */
export function normaliseDomain(raw: unknown): string | null {
  let s = String(raw ?? "").trim().toLowerCase()
  if (!s) return null
  if (!/^https?:\/\//.test(s)) s = "https://" + s
  const netloc = s.replace(/^https?:\/\//, "").split(/[/?#]/)[0]
  let host = netloc.slice(netloc.lastIndexOf("@") + 1)
  host = host.startsWith("[") ? "" : host.split(":")[0]
  if (host.startsWith("www.")) host = host.slice(4)
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(host) || /\.(local|internal|localhost)$/.test(host)) return null
  return host
}

// ── Stripe prices ───────────────────────────────────────────────────────────────────────────

type PriceKind = GeoPriceKind

const PRODUCTS = {
  plan: {
    name: "ItGrows for Business — AI visibility",
    description:
      "Articles on your own domain that answer your buyers' questions, crawler and indexing fixes, and a check of ChatGPT, Claude, Gemini and Perplexity every two weeks.",
    metadata: { product: GEO_PLAN },
  },
  setup: {
    name: "ItGrows for Business — one-time setup",
    description:
      "Your site and its indexes made ready for the AI assistants: crawler access, sitemaps, Bing and Google, the blog. Delivered as a launch report. One-time.",
    metadata: { product: GEO_PLAN, kind: "setup" },
  },
}

/** The product a new price goes under: the plan's prices share the product of the monthly one. */
async function productFor(stripe: Stripe, kind: PriceKind): Promise<string> {
  if (kind === "setup") return (await stripe.products.create(PRODUCTS.setup)).id
  if (kind === "month") return (await stripe.products.create(PRODUCTS.plan)).id
  const month = await stripe.prices.retrieve(await geoPriceId(stripe, "month"))
  return typeof month.product === "string" ? month.product : month.product.id
}

/** A price of the one price, found by its lookup key in lib/geo-pricing.ts; created once on first use. */
export async function geoPriceId(stripe: Stripe, kind: PriceKind): Promise<string> {
  const p = GEO_PRICES[kind]
  const key = p.lookupKey
  if (!key) throw new Error(`no lookup key for the one price's ${kind}`)
  const find = async () => (await stripe.prices.list({ lookup_keys: [key], active: true, limit: 1 })).data[0]?.id
  const found = await find()
  if (found) return found
  try {
    const rec = kind === "setup" ? null : GEO_RECURRING[kind]
    const price = await stripe.prices.create({
      product: await productFor(stripe, kind),
      currency: "usd",
      unit_amount: p.cents,
      lookup_key: key,
      metadata: { product: GEO_PLAN, kind },
      ...(rec ? { recurring: { interval: rec.interval, interval_count: rec.intervalCount } } : {}),
    })
    return price.id
  } catch (err) {
    // Two first checkouts at once: the other one created it.
    const again = await find()
    if (again) return again
    throw err
  }
}

/** A line of a Checkout Session, as stripe.checkout.sessions.create takes it. */
type CheckoutLine = NonNullable<NonNullable<Parameters<Stripe["checkout"]["sessions"]["create"]>[0]>["line_items"]>[number]

/** The product a price goes under: the plan's for the plan, the setup's for the setup — the products
 *  of the one price's monthly and setup prices. */
async function geoProductId(stripe: Stripe, kind: PriceKind): Promise<string> {
  const price = await stripe.prices.retrieve(await geoPriceId(stripe, kind === "setup" ? "setup" : "month"))
  return typeof price.product === "string" ? price.product : price.product.id
}

/** The Checkout lines for the plan at an account's prices (lib/geo-price-test.ts accountPrices), and
 *  the setup with it when it is charged: the one price by its Stripe prices (lookup keys); a price of
 *  the test inline (price_data), on the same products and billing periods, so Stripe needs no price
 *  object made for it and the webhook reads the interval from the subscription as before. */
export async function geoLineItems(stripe: Stripe, p: GeoPrices, interval: GeoInterval, setup: boolean): Promise<CheckoutLine[]> {
  const line = async (kind: PriceKind): Promise<CheckoutLine> => {
    if (p[kind].lookupKey) return { price: await geoPriceId(stripe, kind), quantity: 1 }
    const rec = kind === "setup" ? null : GEO_RECURRING[kind]
    return {
      quantity: 1,
      price_data: {
        currency: "usd",
        product: await geoProductId(stripe, kind),
        unit_amount: p[kind].cents,
        ...(rec ? { recurring: { interval: rec.interval, interval_count: rec.intervalCount } } : {}),
      },
    }
  }
  return [await line(interval), ...(setup ? [await line("setup")] : [])]
}

let productTextDone = false
/** The plan's and the setup's products as PRODUCTS has them now. Stripe Checkout shows the product's text,
 *  and it is written only when the product is made: 07.12.2026 Checkout still said "a weekly check… Month
 *  to month." (22.10.2026), on the 3-month plan too. Checked once per server instance (app/pay/[plan],
 *  after the redirect); a failure is logged and tried again next time. */
export async function syncGeoProductText(stripe: Stripe) {
  if (productTextDone) return
  productTextDone = true
  try {
    for (const kind of ["month", "setup"] as const) {
      const want = kind === "setup" ? PRODUCTS.setup : PRODUCTS.plan
      const id = await geoProductId(stripe, kind)
      const have = await stripe.products.retrieve(id)
      if (have.name !== want.name || (have.description ?? "") !== want.description)
        await stripe.products.update(id, { name: want.name, description: want.description })
    }
  } catch (err) {
    productTextDone = false
    console.error("[geo-business] product text", err instanceof Error ? err.message : err)
  }
}

// ── launch rewards (lib/geo-promo.ts) ───────────────────────────────────────────────────────

/** The coupon of the "first month 50% off" reward: 50% off the plan's product (so not the setup line),
 *  on the first invoice only. The one Stripe object the rewards need: found by its id, made on first use. */
export const HALF_MONTH_COUPON = "itgrows-geo-launch-month-half"

async function halfMonthCoupon(stripe: Stripe): Promise<string> {
  const find = async () => {
    try {
      return (await stripe.coupons.retrieve(HALF_MONTH_COUPON)).id
    } catch (err) {
      if ((err as { code?: string }).code === "resource_missing") return null
      throw err
    }
  }
  const found = await find()
  if (found) return found
  try {
    const coupon = await stripe.coupons.create({
      id: HALF_MONTH_COUPON,
      name: "Launch reward: first month 50% off",
      percent_off: 50,
      duration: "once",
      applies_to: { products: [await geoProductId(stripe, "month")] },
      metadata: { product: GEO_PLAN, kind: "launch_reward", reward: "month_half" },
    })
    return coupon.id
  } catch (err) {
    // Two first checkouts at once: the other one created it.
    const again = await find()
    if (again) return again
    throw err
  }
}

/** What a plan checkout charges, with a launch reward or without. */
export interface GeoCheckoutPlan {
  lineItems: CheckoutLine[]
  /** The first-month reward's coupon. */
  discounts?: { coupon: string }[]
  /** A first payment that covers more than one period: the subscription's first charge waits until
   *  then (Stripe's trial_end), in Unix seconds. */
  trialEnd?: number
  /** Checkout's text above the pay button: what the reward does and when the next payment is. */
  note?: string
  /** The first payment, in cents, and whether the setup is on it. */
  cents: number
  setup: boolean
}

const longDate = (unix: number) =>
  new Date(unix * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })

/** The checkout of the plan at an account's prices. Without a reward: geoLineItems, as before. With
 *  one (matched to this site and way to pay by lib/geo-promo-server.ts checkoutReward):
 *  - setup_free: the month without its setup line;
 *  - month_half: the month and the setup as usual, with the coupon (50% off the plan's line, once);
 *  - quarter_plus_month: the 3 months as a one-time line on the plan's product, and the quarterly plan
 *    with a trial until 4 months from now, when its first charge, at the regular price, comes;
 *  - year_30: the year at 30% off as a one-time line, and the yearly plan at its regular price with a
 *    trial until a year from now.
 *  Stripe puts a subscription checkout's one-time lines on its first invoice, charged at once, also
 *  with a trial; Checkout shows the time paid for as a trial, so the note says what it is. */
export async function geoCheckoutPlan(
  stripe: Stripe,
  p: GeoPrices,
  interval: GeoInterval,
  setupCharged: boolean,
  reward: WheelReward | null
): Promise<GeoCheckoutPlan> {
  if (!reward)
    return {
      lineItems: await geoLineItems(stripe, p, interval, setupCharged),
      cents: p[interval].cents + (setupCharged ? p.setup.cents : 0),
      setup: setupCharged,
    }
  const t = rewardTerms(p, reward, setupCharged)
  const once = async (cents: number): Promise<CheckoutLine> => ({
    quantity: 1,
    price_data: { currency: "usd", product: await geoProductId(stripe, "month"), unit_amount: cents },
  })
  switch (reward) {
    case "setup_free":
      return {
        lineItems: await geoLineItems(stripe, p, "month", false),
        cents: t.afterCents,
        setup: false,
        note: `Launch reward: no setup fee. You pay ${p.month.label} for your first month and no setup fee; then ${p.month.label} a month.`,
      }
    case "month_half":
      return {
        lineItems: await geoLineItems(stripe, p, "month", setupCharged),
        discounts: [{ coupon: await halfMonthCoupon(stripe) }],
        cents: t.afterCents,
        setup: setupCharged,
        note: `Launch reward: your first month is 50% off, ${usd(t.planCents)} instead of ${p.month.label}${
          setupCharged ? `, plus the one-time ${p.setup.label} setup` : ""
        }; then ${p.month.label} a month.`,
      }
    case "quarter_plus_month": {
      const next = monthsLater(new Date(), t.months)
      return {
        lineItems: [await once(t.planCents), ...(await geoLineItems(stripe, p, "quarter", false))],
        trialEnd: next,
        cents: t.afterCents,
        setup: false,
        note: `Launch reward: 3 months + 1 extra month. You pay ${p.quarter.label} today for your first 4 months (Stripe shows them as a trial). Your next payment, ${p.quarter.label} for 3 months, is on ${longDate(next)}.`,
      }
    }
    case "year_30": {
      const next = monthsLater(new Date(), t.months)
      return {
        lineItems: [await once(t.planCents), ...(await geoLineItems(stripe, p, "year", false))],
        trialEnd: next,
        cents: t.afterCents,
        setup: false,
        note: `Launch reward: a year at 30% off. You pay ${usd(t.planCents)} today for your first year (Stripe shows it as a trial). The plan renews at ${p.year.label} a year on ${longDate(next)} unless you cancel.`,
      }
    }
  }
}

/** A plan paid with a reward, for Kiryl's Telegram line. */
function rewardPaidRu(reward: WheelReward, p: GeoPrices, setupCharged: boolean): string {
  const t = rewardTerms(p, reward, setupCharged)
  switch (reward) {
    case "setup_free":
      return `${p.month.label}/мес, запуск бесплатно (награда)`
    case "month_half":
      return `первый месяц ${usd(t.planCents)} (−50%), дальше ${p.month.label}/мес${setupCharged ? ` + запуск ${p.setup.label}` : ", запуск уже был оплачен раньше"}`
    case "quarter_plus_month":
      return `${p.quarter.label} за 3 мес + 1 мес в подарок (следующее списание через 4 мес)`
    case "year_30":
      return `${usd(t.planCents)} за первый год (−30%), дальше ${p.year.label}/год`
  }
}

/** The user's Stripe customer (the same one the LinkedIn/X plans use), created if they have none. */
export async function stripeCustomerFor(stripe: Stripe, userId: string): Promise<string | null> {
  const [user] = await db
    .select({ email: users.email, name: users.name, stripeCustomerId: users.stripeCustomerId })
    .from(users)
    .where(eq(users.id, userId))
  if (!user) return null
  if (user.stripeCustomerId) return user.stripeCustomerId
  const customer = await stripe.customers.create({ email: user.email, name: user.name ?? undefined, metadata: { userId } })
  await db.update(users).set({ stripeCustomerId: customer.id }).where(eq(users.id, userId))
  return customer.id
}

// ── webhook ─────────────────────────────────────────────────────────────────────────────────

const PAID = new Set(["active", "trialing", "past_due"])

/** Month, 3 months or a year, read from the subscription's recurring price (it is what the customer
 *  pays even if the plan was switched in Stripe), else from the checkout metadata. */
export function geoSubscriptionInterval(sub: Stripe.Subscription): GeoInterval | null {
  const rec = sub.items?.data?.find((i) => i.price?.recurring)?.price?.recurring
  if (rec?.interval === "year") return "year"
  if (rec?.interval === "month" && rec.interval_count === 3) return "quarter"
  if (rec?.interval === "month" && rec.interval_count === 1) return "month"
  const meta = sub.metadata?.interval
  return isGeoInterval(meta) ? meta : null
}

/** The customer's live plan subscriptions for one site (active, trialing or past due): normally one
 *  at most, as checkout refuses a second. Stripe's list without a status leaves out the cancelled. */
export async function liveGeoSubscriptions(stripe: Stripe, customer: string, domain: string): Promise<Stripe.Subscription[]> {
  const live: Stripe.Subscription[] = []
  for await (const s of stripe.subscriptions.list({ customer, limit: 100 })) {
    if (s.metadata?.plan === GEO_PLAN && s.metadata?.domain === domain && PAID.has(s.status)) live.push(s)
  }
  return live
}

/** The account's live GEO subscriptions on ANY Stripe customer, found by the account's id in their metadata
 *  (Stripe search; it can lag about a minute behind a change, and is not always available: then none).
 *  A plan bought through a payment link sits on the customer its Checkout made (lib/geo-direct.ts), which
 *  is not the account's own when the account already had one: Cancel plan, Manage subscription and
 *  account deletion look here too. */
export async function geoSubscriptionsOfUser(stripe: Stripe, userId: string, strict = false): Promise<Stripe.Subscription[]> {
  const found: Stripe.Subscription[] = []
  if (!/^[0-9a-f-]{36}$/i.test(userId)) return found
  try {
    for await (const s of stripe.subscriptions.search({ query: `metadata['plan']:'${GEO_PLAN}' AND metadata['userId']:'${userId}'`, limit: 100 })) {
      if (s.metadata?.userId === userId && PAID.has(s.status)) found.push(s)
    }
  } catch (err) {
    // strict (account deletion): the caller reports it, a subscription must not keep charging unseen.
    if (strict) throw err
    console.error("[geo-business] subscriptions of user", err instanceof Error ? err.message : err)
  }
  return found
}

/** SQL, true when the site has had a paid plan before, by anyone: the one-time setup is the launch
 *  of the SITE, done once, so a new plan for it starts without the setup whoever buys it (an invoice
 *  client turned off, an account deleted and made again, a colleague). Our own records: any follow of
 *  the domain on the plan (plan_interval) or bought for it through checkout or by invoice
 *  (research_session "plan:<checkout>" / "invoice", kept after the plan ends), and any plan checkout
 *  or paid geo_business subscription state recorded for the domain (analytics_events, kept after an
 *  account is deleted). `domain` is a value or a column (sql.raw("s.domain")). */
export function geoPlanBeforeSql(domain: SQL | string): SQL {
  return sql`(EXISTS (SELECT 1 FROM geo_follows pf JOIN geo_sites ps ON ps.id = pf.site_id
                      WHERE ps.domain = ${domain}
                        AND (pf.plan_interval IS NOT NULL OR pf.research_session LIKE 'plan:%' OR pf.research_session = 'invoice'))
           OR EXISTS (SELECT 1 FROM analytics_events e
                      WHERE e.event IN ('geo_checkout_completed', 'geo_subscription') AND e.props->>'domain' = ${domain}
                        AND (e.event = 'geo_checkout_completed' OR e.props->>'status' IN ('active', 'trialing', 'past_due'))))`
}

/** A plan subscription for the domain that was paid: live now, or with a paid invoice. */
async function geoSubscriptionPaid(stripe: Stripe, s: Stripe.Subscription, domain: string): Promise<boolean> {
  if (s.metadata?.plan !== GEO_PLAN || s.metadata?.domain !== domain) return false
  if (PAID.has(s.status)) return true
  return (await stripe.invoices.list({ subscription: s.id, status: "paid", limit: 1 })).data.length > 0
}

/** Whether the site has had a paid plan before, by anyone (so its setup is not charged again): our
 *  records (geoPlanBeforeSql), else any plan subscription for the domain in Stripe, on any customer,
 *  live or ended, that was paid; and the customer's own, should the search miss one. /api/geo/checkout
 *  charges by it and the plan page shows by it (/api/geo/launch/setup), so the two agree. A null
 *  customer (none yet) has no subscriptions of its own. Whose account asks does not matter: the setup
 *  is per site (`_userId` stays for the callers). */
export async function geoPlanPaidBefore(stripe: Stripe, _userId: string, customer: string | null, domain: string): Promise<boolean> {
  const [own] = rows(await db.execute(sql`SELECT ${geoPlanBeforeSql(domain)} AS before`))
  if (own?.before === true) return true
  try {
    const query = `metadata['plan']:'${GEO_PLAN}' AND metadata['domain']:'${domain.replace(/['\\]/g, "")}'`
    for await (const s of stripe.subscriptions.search({ query, limit: 100 })) {
      if (await geoSubscriptionPaid(stripe, s, domain)) return true
    }
  } catch (err) {
    // Search can be unavailable; the customer's own list below still counts.
    console.error("[geo-business] subscription search", domain, err instanceof Error ? err.message : err)
  }
  if (!customer) return false
  for await (const s of stripe.subscriptions.list({ customer, status: "all", limit: 100 })) {
    if (await geoSubscriptionPaid(stripe, s, domain)) return true
  }
  return false
}

/** Mirror a GEO subscription's state onto the follow it was bought for. What is written is the
 *  subscription as Stripe has it now, not the event's copy: events come out of order and are retried,
 *  and an old "active" must not put a cancelled customer back on the plan. A subscription that has
 *  ended leaves the follow paid while another live one covers the same site. A site bought before it
 *  was followed (the plan page) is followed first, once the plan is paid (followPaidSite), whichever
 *  event says so first. A failed lookup, or a follow that may still pass, throws, so Stripe sends the
 *  event again. */
export async function syncGeoSubscription(eventSub: Stripe.Subscription, event: string) {
  const stripe = stripeClient()
  let sub: Stripe.Subscription
  try {
    sub = await stripe.subscriptions.retrieve(eventSub.id)
  } catch (err) {
    if ((err as { code?: string }).code !== "resource_missing") throw err
    sub = { ...eventSub, status: "canceled" } // gone from Stripe: nothing is paid
  }
  const userId = sub.metadata?.userId
  const domain = sub.metadata?.domain
  if (!userId || !domain) return
  let current = sub
  if (!PAID.has(sub.status)) {
    const customer = typeof sub.customer === "string" ? sub.customer : sub.customer.id
    const other = (await liveGeoSubscriptions(stripe, customer, domain)).find((s) => s.metadata?.userId === userId)
    if (other) current = other
  }
  const paid = PAID.has(current.status)
  if (paid) await followPaidSite(current.id, userId, domain)
  const interval = paid ? geoSubscriptionInterval(current) : null
  await db.execute(sql`
    UPDATE geo_follows f SET plan = ${paid ? "paid" : "free"}, plan_interval = ${interval}
    FROM geo_sites s
    WHERE s.id = f.site_id AND f.user_id = ${userId} AND s.domain = ${domain}`)
  const props = { domain, status: sub.status, interval, event, subscription: sub.id, ...(current !== sub ? { live: current.id } : {}) }
  // Only for an account that still exists: deleting one (/api/user/delete) cancels its subscriptions,
  // and their events, coming after, must not leave a row signed with it behind.
  await db
    .execute(sql`INSERT INTO analytics_events (user_id, event, path, props)
      SELECT u.id, 'geo_subscription', '/stripe/webhook', ${JSON.stringify(props)}::jsonb FROM users u WHERE u.id = ${userId}`)
    .catch(() => {})
}

/** Records a webhook event for a checkout once; false if it was already recorded (a replay). */
async function firstTime(userId: string, event: string, props: Record<string, unknown> & { session: string }) {
  try {
    const seen = rows(
      await db.execute(sql`SELECT 1 FROM analytics_events WHERE event = ${event} AND props->>'session' = ${props.session} LIMIT 1`)
    )
    if (seen.length) return false
    await db.execute(sql`INSERT INTO analytics_events (user_id, event, path, props)
      VALUES (${userId}, ${event}, '/stripe/webhook', ${JSON.stringify(props)}::jsonb)`)
  } catch {
    // Analytics must never block the webhook; a second message is the lesser harm.
  }
  return true
}

async function buyer(userId: string) {
  const [u] = await db.select({ email: users.email, name: users.name }).from(users).where(eq(users.id, userId)).limit(1)
  return `${u?.name ?? ""} ${u?.email ?? ""}`.trim()
}

/** A site bought on the plan page before it was followed (/api/geo/checkout "add": the plan page only
 *  had the VM read it, so no report is handed out before payment), once Stripe says the plan is paid
 *  (syncGeoSubscription): the VM follows it now and queues its day-0 report (or answers with the one
 *  made this week), as for a site followed before checkout, with no address and no slot (a paid report
 *  is held to neither free-report limit). The site was read minutes ago, so this is quick. What may
 *  pass (the VM down or slow, the assistants' API failing while the questions are worked out) throws,
 *  so Stripe retries the event; what will not pass is left to Kiryl. Each case reaches him once per
 *  subscription. Nothing to do for a site already followed, or for an account that no longer exists.
 *  Several events of one payment may ask at once: the VM queues one report per site (geo_check/service.py
 *  baseline takes a lock per site), so the others get the one just queued. */
async function followPaidSite(subscriptionId: string, userId: string, domain: string) {
  const [state] = rows(
    await db.execute(sql`
      SELECT EXISTS (SELECT 1 FROM users u WHERE u.id::text = ${userId}) AS account,
             EXISTS (SELECT 1 FROM geo_follows f JOIN geo_sites s ON s.id = f.site_id
                     WHERE f.user_id = ${userId} AND s.domain = ${domain}) AS followed`)
  )
  if (state?.account !== true || state.followed === true) return
  const r = await geoCheck<PublicRun>("/baseline", { domain, user_id: userId }, 50_000).catch(() => ({
    status: 504,
    data: { error: "timeout" } as Partial<PublicRun> & { error?: string },
  }))
  if (r.status === 200 || r.status === 202) return
  const error = r.data.error ?? String(r.status)
  if (r.status === 400 || r.status === 429 || (r.status === 422 && error !== "questions_failed")) {
    if (await firstTime(userId, "geo_plan_unfollowable", { session: subscriptionId, domain, error }))
      await notifyOwner(
        `⚠️ План GEO оплачен, но сайт не подключился (${error}) — подключить руками и запустить отчёт.\n👤 ${await buyer(userId)}\n🌐 ${domain}\nStripe: ${subscriptionId}`
      )
    return
  }
  if (await firstTime(userId, "geo_plan_follow_retry", { session: subscriptionId, domain, error }))
    await notifyOwner(
      `⚠️ План GEO оплачен, сайт пока не подключился (${error}) — Stripe повторит сам. Если не пройдёт за день — подключить руками.\n👤 ${await buyer(userId)}\n🌐 ${domain}\nStripe: ${subscriptionId}`
    )
  throw new Error(`geo-check /baseline ${r.status} ${error}`)
}

/** The plan was bought: the follow becomes paid (syncGeoSubscription, which first follows a site
 *  bought unfollowed). The checkout is recorded on the follow (research_session "plan:<checkout>",
 *  which geoPlanBeforeSql reads: the site's setup is paid) and stays after the plan ends. Safe to
 *  replay: every column keeps its first value. */
export async function geoPlanCheckoutCompleted(session: Stripe.Checkout.Session, sub: Stripe.Subscription, event: string) {
  await syncGeoSubscription(sub, event)
  const userId = sub.metadata?.userId ?? session.metadata?.userId
  const domain = sub.metadata?.domain ?? session.metadata?.domain
  if (!userId || !domain) return
  await db.execute(sql`
    UPDATE geo_follows f SET research_paid_at = COALESCE(f.research_paid_at, now()),
                             research_session = COALESCE(f.research_session, ${`plan:${session.id}`})
    FROM geo_sites s
    WHERE s.id = f.site_id AND f.user_id = ${userId} AND s.domain = ${domain}`)
  const interval = geoSubscriptionInterval(sub) ?? "month"
  const meta = (k: string) => sub.metadata?.[k] ?? session.metadata?.[k]
  // A launch reward of the wheel was applied (/api/geo/checkout metadata.reward, lib/geo-promo.ts): it
  // is used now, once; a failure throws, so Stripe sends the event again. Safe to replay.
  const rewardMeta = meta("reward")
  const reward = isWheelReward(rewardMeta) ? rewardMeta : null
  if (reward)
    await db.execute(sql`
      UPDATE users SET geo_promo = geo_promo || jsonb_build_object('used_at', now(), 'session', ${session.id}::text)
      WHERE id::text = ${userId} AND geo_promo->>'reward' = ${reward} AND geo_promo->>'used_at' IS NULL`)
  if (!(await firstTime(userId, "geo_checkout_completed", { session: session.id, domain, interval }))) return
  // The prices it was bought at (/api/geo/checkout metadata): month_cents, the monthly price, and
  // variant, the price test's variant or "none" for the one price outside the test. A checkout opened
  // before the test has neither: the one price.
  const monthCents = Number(meta("month_cents")) || ONE_PRICE_MONTH
  const variant = Number(meta("variant")) || null
  const p = geoPrices(monthCents)
  const price = p[interval]
  // metadata.setup = "0": the site had the plan before, so its one-time setup was not charged again.
  const setupCharged = meta("setup") !== "0"
  await firstTime(userId, "geo_plan_paid", {
    session: session.id,
    domain,
    interval,
    variant,
    month_cents: monthCents,
    amount: session.amount_total ?? null,
    reward,
  })
  const terms = reward
    ? rewardPaidRu(reward, p, setupCharged)
    : interval === "quarter"
      ? `${price.label} за 3 мес`
      : interval === "year"
        ? `${price.label} за год`
        : setupCharged
          ? `${price.label}/мес + запуск ${p.setup.label}`
          : `${price.label}/мес, запуск уже был оплачен раньше`
  await notifyOwner(
    `💳 GEO оплачен: ${terms}\n🧪 ${variantLine(variant, monthCents)} · списано ${usd(session.amount_total ?? 0)}${
      reward ? `\n🎡 награда колеса: ${REWARD_RU[reward]}` : ""
    }\n👤 ${await buyer(userId)}\n🌐 ${domain}\nДальше: подключить сайт клиента и поставить статьи.`
  )
}

/** A report checkout opened before the report became free (27 Oct 2026) was paid: open it on the
 *  follow, as it was sold. No new checkout of it is opened (/api/geo/research-checkout answers 410),
 *  so this only honours a payment already on its way; the report itself is free now, so it opens the
 *  same either way. A site the buyer does not follow yet is followed first through the VM, which also
 *  queues its report (no address passed: a bought report is not held to the one-per-connection limit).
 *  What may pass — the VM down or slow, the assistants' API failing while the questions are worked
 *  out — throws, so Stripe retries the event; what will not pass is left to Kiryl to refund. Each case
 *  reaches him once per payment. Safe to replay; a second payment for a site already unlocked is
 *  flagged for a refund. */
export async function unlockGeoResearch(session: Stripe.Checkout.Session, paidAtUnix: number) {
  const userId = session.metadata?.userId
  let domain = normaliseDomain(session.metadata?.domain)
  if (!userId || !domain) return
  const paid = usd(session.amount_total ?? 0)
  const findFollow = async (d: string) =>
    rows(
      await db.execute(sql`SELECT f.id FROM geo_follows f JOIN geo_sites s ON s.id = f.site_id
                           WHERE f.user_id = ${userId} AND s.domain = ${d}`)
    )[0]

  let follow = await findFollow(domain)
  if (!follow) {
    const r = await geoCheck<PublicRun>("/baseline", { domain, user_id: userId }, 50_000).catch(() => ({
      status: 504,
      data: { error: "timeout" } as Partial<PublicRun> & { error?: string },
    }))
    const error = r.data.error ?? String(r.status)
    // geo_check/service.py: "questions_failed" is the assistants' API failing while the questions
    // are worked out (a timeout, an overload), so it is tried again like a VM that did not answer.
    if (r.status === 400 || r.status === 429 || (r.status === 422 && error !== "questions_failed")) {
      // The site cannot be followed (a bad address, unreachable, or over the per-user cap): the money
      // is in, the report is not, so Kiryl refunds or sorts it out by hand.
      if (await firstTime(userId, "geo_research_unfollowable", { session: session.id, domain, error }))
        await notifyOwner(
          `⚠️ Старый платный отчёт (${paid}) оплачен, но сайт не подключился (${error}) — вернуть деньги или разобраться.\n👤 ${await buyer(userId)}\n🌐 ${domain}\nStripe: ${session.id}`
        )
      return
    }
    if (r.status !== 200 && r.status !== 202) {
      if (await firstTime(userId, "geo_research_retry", { session: session.id, domain, error }))
        await notifyOwner(
          `⚠️ Старый платный отчёт (${paid}) оплачен, сайт пока не подключился (${error}) — Stripe повторит сам. Если не пройдёт за день — вернуть деньги.\n👤 ${await buyer(userId)}\n🌐 ${domain}\nStripe: ${session.id}`
        )
      throw new Error(`geo-check /baseline ${r.status} ${error}`)
    }
    domain = r.data.domain ?? domain
    follow = await findFollow(domain)
    if (!follow) throw new Error(`no follow for ${domain} after /baseline`)
  }

  const [unlocked] = rows(
    await db.execute(sql`
      UPDATE geo_follows SET research_paid_at = to_timestamp(${paidAtUnix}::double precision), research_session = ${session.id}
      WHERE id = ${follow.id as string}::uuid AND research_paid_at IS NULL
      RETURNING id`)
  )
  if (!unlocked) {
    // A replay of this payment, or a second payment for a site that was already unlocked (two tabs,
    // or a click while the first payment was on its way here): that one is refunded.
    const [prev] = rows(await db.execute(sql`SELECT research_session FROM geo_follows WHERE id = ${follow.id as string}::uuid`))
    if (prev?.research_session !== session.id && (await firstTime(userId, "geo_research_duplicate", { session: session.id, domain })))
      await notifyOwner(
        `⚠️ Второй платёж за уже открытый отчёт — вернуть ${paid}.\n👤 ${await buyer(userId)}\n🌐 ${domain}\nStripe: ${session.id}`
      )
    return
  }
  await db
    .execute(sql`INSERT INTO analytics_events (user_id, event, path, props)
      VALUES (${userId}, 'geo_research_paid', '/stripe/webhook', ${JSON.stringify({ domain, session: session.id })}::jsonb)`)
    .catch(() => {})
  await notifyOwner(`💳 GEO: оплачен старый платный отчёт (${paid}), открыт\n👤 ${await buyer(userId)}\n🌐 ${domain}`)
}

export async function notifyOwner(text: string) {
  await sendOwner(text)
}

// ── The ladder's Stripe products and prices (lib/geo-pricing.ts LADDER; VOS 204/205, 21 Dec 2026) ─────────────────
// Metadata plan "geo_ladder" on every Checkout of /pay/audit, /pay/sprint, /pay/sprint-2, /pay/sprint-3900(-2) and
// /pay/support: the webhook tells Kiryl and, for the audit, makes the sprint credit. No account is opened by itself:
// the work starts with Kiryl's email (the contract with the dated work list), as for Pro before.
export const GEO_LADDER = "geo_ladder"

const LADDER_PRODUCTS: Record<"audit" | "sprint" | "support", { name: string; description: string }> = {
  audit: {
    name: "ItGrows AI Visibility Audit",
    description:
      "240 answers (20 questions x 4 AI assistants x 3 asks): who is named instead of you and why, a 90-day plan, and a 30-minute review. One-time. Credited to the 90-Day Sprint if the sprint is paid within 30 days.",
  },
  sprint: {
    name: "ItGrows 90-Day Sprint (installment)",
    description:
      "One of two equal payments for the 90-Day Sprint: setup and site fixes, up to 12 articles a month on your domain, directory profiles, measurements on day 0, 45 and 90, and a report.",
  },
  support: {
    name: "ItGrows Support (after the sprint)",
    description: "Ongoing AI-visibility work after the 90-Day Sprint, billed monthly, 3 months minimum.",
  },
}

const ladderProductKind = (step: LadderStep): "audit" | "sprint" | "support" =>
  step === "audit" ? "audit" : step === "support" ? "support" : "sprint"

/** The Stripe price of a ladder link, found by its lookup key; the product and price are made on first use. */
export async function ladderPriceId(stripe: Stripe, step: LadderStep): Promise<string> {
  const link = LADDER_LINKS[step]
  const find = async () => (await stripe.prices.list({ lookup_keys: [link.lookupKey], active: true, limit: 1 })).data[0]?.id
  const found = await find()
  if (found) return found
  try {
    const kind = ladderProductKind(step)
    const existing = (await stripe.products.search({ query: `metadata['product']:'${GEO_LADDER}' AND metadata['kind']:'${kind}' AND active:'true'`, limit: 1 })).data[0]
    const product = existing?.id ?? (await stripe.products.create({ ...LADDER_PRODUCTS[kind], metadata: { product: GEO_LADDER, kind } })).id
    const price = await stripe.prices.create({
      product,
      currency: "usd",
      unit_amount: link.cents,
      lookup_key: link.lookupKey,
      metadata: { product: GEO_LADDER, kind },
      ...(link.recurring ? { recurring: { interval: "month" as const, interval_count: 1 } } : {}),
    })
    return price.id
  } catch (err) {
    const again = await find()
    if (again) return again
    throw err
  }
}

/** The audit's credit toward the sprint: a one-use promotion code worth the audit, for the sprint's product, valid
 *  LADDER.audit.creditDays days. Made once per paid audit Checkout (the code is derived from the session). */
export async function ladderAuditCredit(stripe: Stripe, session: Stripe.Checkout.Session): Promise<string | null> {
  const code = ("AUDIT" + session.id.slice(-8)).toUpperCase().replace(/[^A-Z0-9]/g, "")
  try {
    const have = (await stripe.promotionCodes.list({ code, limit: 1 })).data[0]
    if (have) return code
    const sprintPrice = await stripe.prices.retrieve(await ladderPriceId(stripe, "sprint"))
    const product = typeof sprintPrice.product === "string" ? sprintPrice.product : sprintPrice.product.id
    const redeemBy = Math.floor(Date.now() / 1000) + LADDER.audit.creditDays * 86400
    const coupon = await stripe.coupons.create({
      amount_off: LADDER.audit.cents,
      currency: "usd",
      duration: "once",
      max_redemptions: 1,
      redeem_by: redeemBy,
      applies_to: { products: [product] },
      name: "Audit credit toward the sprint",
      metadata: { product: GEO_LADDER, audit_session: session.id },
    })
    await stripe.promotionCodes.create({
      promotion: { type: "coupon", coupon: coupon.id },
      code,
      max_redemptions: 1,
      expires_at: redeemBy,
      metadata: { audit_session: session.id },
    })
    return code
  } catch (e) {
    console.error("[ladder] audit credit", session.id, e instanceof Error ? e.message : e)
    return null
  }
}

/** One Telegram line for Kiryl about a ladder payment. */
export function ladderPaidLine(session: Stripe.Checkout.Session, credit: string | null): string {
  const m = session.metadata ?? {}
  const amount = usd(session.amount_total ?? 0)
  const email = session.customer_details?.email ?? session.customer_email ?? ""
  const site = (session.custom_fields ?? []).find((f) => f.key === "website")?.text?.value ?? m.domain ?? ""
  const what: Record<string, string> = {
    audit: "аудит",
    sprint: "спринт, платёж 1 из 2",
    "sprint-2": "спринт, платёж 2 из 2",
    "sprint-3900": "спринт $3 900 (тест звонков), платёж 1 из 2",
    "sprint-3900-2": "спринт $3 900 (тест звонков), платёж 2 из 2",
    support: "поддержка, первый месяц",
  }
  return `💰 itgrows оплачено: ${what[m.step] ?? m.step} ${amount} — ${email}${site ? ` — ${site}` : ""}${credit ? `\nЗачёт в спринт: промокод ${credit} (на ${LADDER.audit.creditDays} дней)` : ""}`
}
