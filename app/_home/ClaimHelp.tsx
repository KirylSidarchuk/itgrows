"use client"

import { useEffect, useSyncExternalStore } from "react"

// 09.12.2026 site storm (agent-strategy, 5_verdict.md; Kiryl «все прямо сейчас фикси»): since 8 Dec the ads also
// match "claim business on chatgpt" and "chatgpt business profile". Those people want the how-to, and the page
// answered them with a sale plus a line that a claimed profile doesn't help. Now, when the ad keyword (kw, set by
// the ad's final URL) is about claiming, they get the 3 steps first, with OpenAI's help page as the source, then
// the bridge to the check right under it. Everyone else keeps the one line under the check, as before.
// English only: the ads run in English. Shown once per page view: geo_claim_help_view.

const HELP = "https://help.openai.com/en/articles/20001635-setting-up-your-business-on-chatgpt"
const CLAIM = /claim|verif|profile|business hub|listing/i

function isClaimVisit(): boolean {
  try {
    const kw = new URLSearchParams(window.location.search).get("kw") ?? ""
    return CLAIM.test(kw)
  } catch {
    return false
  }
}

const noop = () => () => {}

function track(event: string, props?: Record<string, unknown>) {
  try {
    navigator.sendBeacon("/api/track", JSON.stringify({ event, path: "/business", props, anon_id: localStorage.getItem("itg_anon") }))
  } catch {
    // Analytics never gets in the way.
  }
}

export default function ClaimHelp({ variant }: { variant: "block" | "line" }) {
  // The server HTML has the line (as before); the block appears after load for a claim keyword only.
  const claim = useSyncExternalStore(noop, isClaimVisit, () => false)
  useEffect(() => {
    if (claim && variant === "block") track("geo_claim_help_view", { kw: new URLSearchParams(window.location.search).get("kw") })
  }, [claim, variant])

  if (variant === "line") {
    if (claim) return null
    return (
      <p className="max-w-2xl mx-auto mt-5 text-sm sm:text-base text-slate-700">
        Claimed your business in ChatGPT&apos;s Business Hub? Good start, but{" "}
        <a href={HELP} target="_blank" rel="noopener" className="underline hover:text-[#1b1916]">OpenAI says</a>{" "}
        a claimed profile doesn&apos;t change how visible you are in ChatGPT. The check shows whether it names you today.
      </p>
    )
  }

  if (!claim) return null
  return (
    <div className="max-w-2xl mx-auto mb-6 rounded-2xl border border-violet-200 bg-white/80 px-5 py-5 text-left">
      <p className="font-extrabold text-lg sm:text-xl leading-snug">Claiming your business on ChatGPT? Here&apos;s how, in 3 steps</p>
      <ol className="mt-3 space-y-2 text-sm sm:text-base text-slate-700 list-decimal pl-5">
        <li>In ChatGPT, find your business listing and choose to claim it. It&apos;s in beta since 10 Nov 2026, for existing US listings first.</li>
        <li>Prove you&apos;re connected to it: a code to the business phone or email, or a DNS record on your website&apos;s domain.</li>
        <li>OpenAI reviews the claim and emails you, then asks for a short identity check.</li>
      </ol>
      <p className="mt-2 text-xs text-slate-500">
        Source:{" "}
        <a href={HELP} target="_blank" rel="noopener" className="underline hover:text-[#1b1916]">OpenAI Help Center, Setting up your business on ChatGPT</a>
      </p>
      <p className="mt-4 text-sm sm:text-base font-semibold text-[#1b1916]">
        One thing the profile doesn&apos;t do: OpenAI says a claimed profile doesn&apos;t decide who ChatGPT recommends. Type your site below
        and see in 30 seconds whether it names you today, or a competitor. <span aria-hidden className="text-violet-600">↓</span>
      </p>
    </div>
  )
}
