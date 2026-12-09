"use client"

import { useState } from "react"
import { setConsent, useConsent } from "@/components/consent/consent"

// "Do not sell or share my info" (decision №80, Kiryl 09.12.2026). In the US, Canada outside Quebec and
// Australia the Google Ads tag starts with consent granted (app/layout.tsx); this link turns it off
// anywhere: it stores "declined" (the same choice as Decline in the banner), so Google gets consent
// "denied" now and on every later visit. Shown in the footer of the public pages.
export default function DoNotSellLink({ label, done, className }: { label: string; done: string; className?: string }) {
  const consent = useConsent()
  const [clicked, setClicked] = useState(false)
  if (clicked || consent === "declined") return <span className={className}>{done}</span>
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        try {
          const body = JSON.stringify({ event: "cookie_consent", path: location.pathname, anon_id: "", props: { choice: "declined", via: "do-not-sell" } })
          navigator.sendBeacon?.("/api/track", new Blob([body], { type: "application/json" }))
        } catch {
          /* never block the choice on analytics */
        }
        setConsent("declined")
        setClicked(true)
      }}
    >
      {label}
    </button>
  )
}
