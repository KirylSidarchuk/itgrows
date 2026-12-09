"use client"

import { useEffect, useState } from "react"

// 09.12.2026 copy and design pass (8_copy_design.md block 1): the header's main button. On a computer it is always
// there; on a phone the header shows only the logo and Sign in until the visitor scrolls past the first screen.
export default function HeaderCta({ href, label }: { href: string; label: string }) {
  const [past, setPast] = useState(false)
  useEffect(() => {
    const on = () => setPast(window.scrollY > 560)
    on()
    window.addEventListener("scroll", on, { passive: true })
    return () => window.removeEventListener("scroll", on)
  }, [])
  return (
    <a
      href={href}
      className={`${past ? "inline-flex" : "hidden"} sm:inline-flex items-center whitespace-nowrap rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold px-4 h-10`}
    >
      {label}
    </a>
  )
}
