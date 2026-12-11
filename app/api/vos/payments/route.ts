import { NextRequest, NextResponse } from "next/server"
import Stripe from "stripe"
import { vmAuthorized } from "@/lib/geo-check"

// Venture OS sales ledger (11.12): the payments that came in, read only, for the VM's API token only.
// The site's own Stripe key stays in Vercel; the VM collector (/root/vos_payments.py) passes the list on to VOS,
// which counts payment_received events for the thresholds. Nothing is changed in Stripe.
//   GET /api/vos/payments?since=<unix seconds>   → {payments: [{id, created, amount, currency, email, name, description, ...}]}

export const dynamic = "force-dynamic"
export const maxDuration = 60

export async function GET(req: NextRequest) {
  if (!vmAuthorized(req.headers.get("authorization"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 })
  const key = process.env.STRIPE_SECRET_KEY
  if (!key) return NextResponse.json({ error: "no_stripe_key" }, { status: 500 })
  const since = Math.max(0, Number(req.nextUrl.searchParams.get("since") ?? 0) || 0)
  const stripe = new Stripe(key)
  const out: Record<string, unknown>[] = []
  for await (const c of stripe.charges.list({ created: { gte: since }, limit: 100, expand: ["data.customer"] })) {
    if (c.status !== "succeeded" || !c.paid) continue
    const cust = c.customer && typeof c.customer === "object" && !("deleted" in c.customer && c.customer.deleted) ? (c.customer as Stripe.Customer) : null
    const inv = (c as unknown as { invoice?: string | { id: string } | null }).invoice
    out.push({
      id: c.id,
      created: c.created,
      amount: c.amount / 100,
      amount_refunded: c.amount_refunded / 100,
      refunded: c.refunded,
      currency: c.currency,
      email: c.billing_details?.email ?? c.receipt_email ?? cust?.email ?? null,
      name: c.billing_details?.name ?? cust?.name ?? null,
      description: c.description ?? null,
      statement: c.calculated_statement_descriptor ?? null,
      metadata: c.metadata ?? {},
      invoice: typeof inv === "string" ? inv : inv?.id ?? null,
      customer: cust?.id ?? (typeof c.customer === "string" ? c.customer : null),
    })
    if (out.length >= 1000) break
  }
  return NextResponse.json({ payments: out, since })
}
