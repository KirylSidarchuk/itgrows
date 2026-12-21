import { NextRequest, NextResponse } from "next/server"
import Stripe from "stripe"
import { isAdminRequest } from "@/lib/admin-auth"
import { LADDER_LINKS } from "@/lib/geo-pricing"

// The ladder's Stripe prices (21 Dec 2026, VOS 204/205), for the admin: GET lists every ladder lookup key with
// its price, amount and whether it is active; POST {"archive": "itgrows_sprint_installment_1950"} sets that price
// inactive. Kiryl, 21.12: "2950 пока везде", so the $3,900 call test's price is archived here and nothing else.
// Header token only (lib/admin-auth.ts).

export const dynamic = "force-dynamic"

const TEST_PRICE = "itgrows_sprint_installment_1950"
const KEYS = [...new Set([...Object.values(LADDER_LINKS).map((l) => l.lookupKey), TEST_PRICE])]

function stripe() {
  return new Stripe(process.env.STRIPE_SECRET_KEY!)
}

async function list(s: Stripe) {
  const r = await s.prices.list({ lookup_keys: KEYS, limit: 20, expand: ["data.product"] })
  return r.data.map((p) => ({
    id: p.id,
    lookup_key: p.lookup_key,
    amount: p.unit_amount,
    recurring: p.recurring?.interval ?? null,
    active: p.active,
    product: typeof p.product === "object" && p.product && "name" in p.product ? p.product.name : p.product,
  }))
}

export async function GET(req: NextRequest) {
  if (!isAdminRequest(req)) return new Response("forbidden", { status: 403 })
  return NextResponse.json({ prices: await list(stripe()) })
}

export async function POST(req: NextRequest) {
  if (!isAdminRequest(req)) return new Response("forbidden", { status: 403 })
  const body = (await req.json().catch(() => ({}))) as { archive?: string }
  if (body.archive !== TEST_PRICE) return NextResponse.json({ error: "only the $1,950 test price may be archived here" }, { status: 400 })
  const s = stripe()
  const found = await s.prices.list({ lookup_keys: [TEST_PRICE], limit: 1 })
  const archived: string[] = []
  for (const p of found.data) archived.push((await s.prices.update(p.id, { active: false })).id)
  return NextResponse.json({ archived, prices: await list(s) })
}
