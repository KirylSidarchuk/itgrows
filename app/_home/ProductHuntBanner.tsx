"use client"

import { useSyncExternalStore } from "react"

// 15.12.2026: ItGrows is on Product Hunt today (launch day ends at 00:00 PT on 16.12 = 08:00 UTC). A thin strip
// above the nav sends visitors to the launch page to leave a comment. No vote asks (Product Hunt rules).
// Shown on the client so the home page stays static; gone by itself after the launch day plus a day.
const END = Date.UTC(2026, 11, 17, 8, 0, 0)
const URL = "https://www.producthunt.com/products/itgrows?utm_source=itgrows&utm_medium=site_banner&utm_campaign=ph_launch_1512"

export default function ProductHuntBanner({ en }: { en: boolean }) {
  const show = useSyncExternalStore(
    () => () => {},
    () => Date.now() < END,
    () => false,
  )
  if (!show || !en) return null
  return (
    <div className="px-4 sm:px-6 py-2.5 text-center text-sm text-white" style={{ backgroundColor: "#da552f" }}>
      <b>ItGrows is live on Product Hunt.</b>{" "}
      <a href={URL} target="_blank" rel="noopener" className="underline font-semibold">
        Tell us what AI says about your business →
      </a>
    </div>
  )
}
