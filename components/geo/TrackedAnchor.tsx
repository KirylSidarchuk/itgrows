"use client"

import type { ReactNode } from "react"
import { useLocale } from "@/components/i18n/LocaleProvider"
import { splitLocale } from "@/lib/i18n/config"

// 09.12.2026 rebuild (7_funnel.md part 1): an in-page link that counts its click (geo_cta_click with `where`),
// for server-rendered pages such as "/" (the hero's proof line).
export default function TrackedAnchor({ href, where, className, children }: { href: string; where: string; className?: string; children: ReactNode }) {
  const locale = useLocale()
  const onClick = () => {
    try {
      navigator.sendBeacon(
        "/api/track",
        JSON.stringify({
          event: "geo_cta_click",
          path: splitLocale(window.location.pathname).path,
          props: { where, locale },
          anon_id: localStorage.getItem("itg_anon"),
        })
      )
    } catch {
      // Analytics never gets in the way.
    }
  }
  return (
    <a href={href} onClick={onClick} className={className}>
      {children}
    </a>
  )
}
