"use client"

import { useSyncExternalStore } from "react"
import { CALL_MINUTES, callUrl } from "@/lib/booking"

// 06.12.2026: the pricing card pays straight through Stripe (/pay/998, /pay/1497) and Stripe sends the buyer back
// to "/?paid=1". Say the money arrived and what happens next, with the kickoff call one tap away. Read on the
// client so the home page stays static.
export default function PaidBanner() {
  const paid = useSyncExternalStore(
    () => () => {},
    () => new URLSearchParams(window.location.search).get("paid") === "1",
    () => false,
  )
  if (!paid) return null
  return (
    <div className="bg-emerald-600 text-white px-4 sm:px-6 py-4 text-center text-sm sm:text-base">
      <b>Payment received. Thank you!</b> Kiryl, the founder, will email you within a day to start.{" "}
      <a href={callUrl("paid")} target="_blank" rel="noopener" className="underline font-semibold">
        Or book the {CALL_MINUTES}-minute kickoff call now →
      </a>
    </div>
  )
}
