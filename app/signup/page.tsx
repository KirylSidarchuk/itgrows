"use client"

import { useState, useRef, useEffect, Suspense } from "react"
import { entryProps } from "@/lib/entry-attribution"
import { useRouter, useSearchParams } from "next/navigation"
import { signIn } from "next-auth/react"
import Link from "next/link"
import OAuthButtons from "@/components/auth/OAuthButtons"
import GuestRewardNote from "@/components/geo/GuestRewardNote"
import { usePlanPrices } from "@/components/geo/PriceProvider"
import LocaleLink from "@/components/i18n/LocaleLink"
import { useLocale, useT } from "@/components/i18n/LocaleProvider"
import { geoPriceLabels } from "@/lib/geo-pricing"
import { isBareDomain } from "@/lib/geo-handoff"
import { rich } from "@/lib/i18n/rich"
import signupNs from "@/lib/i18n/messages/signup"

function SignupForm() {
  const m = useT(signupNs)
  // The plan's prices for the "Start the plan" heading, written the page language's way.
  const prices = geoPriceLabels(useLocale(), usePlanPrices())
  const router = useRouter()
  const searchParams = useSearchParams()
  const callbackUrl = searchParams.get("callbackUrl") ?? "/cabinet"
  const planParam = searchParams.get("plan")
  // Arriving from the quick AI check on "/": this account is for that site's report, so the
  // page talks about the report, not about the LinkedIn trial.
  const fromAiCheck = searchParams.get("from") === "ai-check"
  // The site goes into the heading, so only a bare domain counts; anything else gets the report heading.
  const siteParam = (searchParams.get("site") ?? "").trim().toLowerCase()
  const aiSite = isBareDomain(siteParam) ? siteParam : ""
  // "Start the plan" on the pricing block: the same account, headed for the plan rather than the report.
  const aiForPlan = fromAiCheck && callbackUrl.startsWith("/business/dashboard/plan")
  // Headed for the AI-visibility cabinet (the quick check, the pricing block, or /login's "Sign up" from
  // the header's sign-in, which keeps its callbackUrl): the report's heading, and a launch reward won on
  // the website's wheel is reminded (components/geo/GuestRewardNote.tsx).
  const toGeo = callbackUrl.startsWith("/business")

  // Funnel step events (page view -> oauth click / email submit -> complete) so we can see
  // exactly where /signup loses people instead of guessing.
  // Each step carries where the visitor came from and the site they checked, so a site's way from the
  // quick check to an account can be followed.
  const funnel = { from: searchParams.get("from") ?? undefined, site: aiSite || undefined }
  const sgTrack = (event: string, props?: Record<string, unknown>) => {
    try { navigator.sendBeacon("/api/track", JSON.stringify({ event, path: "/signup", props: { ...entryProps(), ...funnel, ...props }, anon_id: localStorage.getItem("itg_anon") })) } catch {}
  }
  useEffect(() => {
    sgTrack("signup_view", { plan: planParam ?? undefined })
    // Once per page view.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [digits, setDigits] = useState(["", "", "", "", "", ""])
  const [step, setStep] = useState<"email" | "pin">("email")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [timeLeft, setTimeLeft] = useState(900) // 15 minutes
  const [resending, setResending] = useState(false)
  const digitRefs = useRef<(HTMLInputElement | null)[]>([])

  const pin = digits.join("")

  // The send-pin errors in the visitor's language: 429 is a new code asked for within a minute of the
  // last one, 400 an address the server refuses.
  const sendPinError = (status: number) => (status === 429 ? m.waitResend : status === 400 ? m.emailInvalid : m.failedToSend)

  // Warm the signup with the posts the visitor just generated on the landing (activation fix):
  // the same localStorage handoff the cabinet reads, so signup feels like "finish what I started".
  const [handoff, setHandoff] = useState<{ posts: string[]; images?: (string | null)[]; n: number } | null>(null)
  const [aiQuick, setAiQuick] = useState<{ named: number; of: number } | null>(null)
  useEffect(() => {
    if (!fromAiCheck) return
    try {
      const h = JSON.parse(localStorage.getItem("itg_geo_handoff") ?? "null") as { site?: string; named?: number | null; of?: number | null } | null
      if (h && h.site === aiSite && typeof h.named === "number" && typeof h.of === "number" && h.of > 0) {
        setAiQuick({ named: h.named, of: h.of })
      }
    } catch { /* ignore */ }
  }, [fromAiCheck, aiSite])
  useEffect(() => {
    try {
      const raw = localStorage.getItem("itgrows_ghost_handoff")
      if (!raw) return
      const h = JSON.parse(raw) as { posts?: string[]; images?: (string | null)[] }
      if (Array.isArray(h.posts) && h.posts.length > 0) {
        setHandoff({ posts: h.posts, images: h.images, n: h.posts.length })
      }
    } catch { /* ignore */ }
  }, [])

  useEffect(() => {
    if (step !== "pin") return
    setTimeLeft(900)
    const interval = setInterval(() => {
      setTimeLeft(t => (t > 0 ? t - 1 : 0))
    }, 1000)
    return () => clearInterval(interval)
  }, [step])

  const formatTime = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`

  // Several digits from box i on: one per box, then the caret goes to the box after the last.
  const spreadDigits = (i: number, s: string) => {
    const next = [...digits]
    const put = s.slice(0, 6 - i).split("")
    put.forEach((c, k) => {
      next[i + k] = c
    })
    setDigits(next)
    digitRefs.current[Math.min(i + put.length, 5)]?.focus()
  }

  const handleDigitChange = (i: number, val: string) => {
    const v = val.replace(/[^0-9]/g, "")
    // The whole code at once (the keyboard's one-time-code suggestion, or a paste) fills every box.
    if (v.length >= 6) {
      // Into a box that held a digit, the box's own digit comes along once: drop it.
      const code = digits[i] && v.length > 6 ? v.replace(digits[i], "") : v
      setDigits(code.slice(0, 6).split(""))
      digitRefs.current[5]?.focus()
      return
    }
    // Typed into a filled box: keep what was typed, wherever the caret was, not the digit it held.
    const typed = digits[i] && v.length > 1 ? v.replace(digits[i], "") : v
    if (typed.length > 1) {
      spreadDigits(i, typed)
      return
    }
    const next = [...digits]
    next[i] = typed
    setDigits(next)
    if (next[i] && i < 5) digitRefs.current[i + 1]?.focus()
  }

  const handleDigitKeyDown = (i: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !digits[i] && i > 0) {
      digitRefs.current[i - 1]?.focus()
    }
  }

  const handleDigitPaste = (e: React.ClipboardEvent) => {
    const text = e.clipboardData.getData("text").replace(/[^0-9]/g, "").slice(0, 6)
    if (text.length === 6) {
      e.preventDefault()
      setDigits(text.split(""))
      digitRefs.current[5]?.focus()
      return
    }
    // Part of a code: from the box it was pasted into.
    const i = digitRefs.current.indexOf(e.target as HTMLInputElement)
    if (text.length > 0 && i >= 0) {
      e.preventDefault()
      spreadDigits(i, text)
    }
  }

  const handleResend = async () => {
    setResending(true)
    setError("")
    try {
      const res = await fetch("/api/auth/send-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, name }),
      })
      if (!res.ok) {
        setError(sendPinError(res.status))
        return
      }
      setTimeLeft(900)
      setDigits(["", "", "", "", "", ""])
      digitRefs.current[0]?.focus()
    } catch {
      setError(m.somethingWrong)
    } finally {
      setResending(false)
    }
  }

  const handleSendPin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)
    sgTrack("signup_email_submit")
    try {
      const res = await fetch("/api/auth/send-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, name }),
      })
      if (!res.ok) {
        setError(sendPinError(res.status))
        setLoading(false)
        return
      }
      setStep("pin")
    } catch {
      setError(m.somethingWrong)
    } finally {
      setLoading(false)
    }
  }

  const reportNewSignup = async () => {
    try {
      const ctl = new AbortController()
      const timer = setTimeout(() => ctl.abort(), 2500)
      const r = await fetch("/api/signup-status", { cache: "no-store", signal: ctl.signal })
      clearTimeout(timer)
      const j = (await r.json()) as { isNew?: boolean; id?: string }
      if (!j.isNew || !j.id) return
      const w = window as unknown as { gtag?: (...args: unknown[]) => void; fbq?: (...args: unknown[]) => void }
      w.gtag?.("event", "conversion", { send_to: "AW-18160234884/SQ7pCN7Sk8gcEITjvNND", transaction_id: "signup_" + j.id })
      w.fbq?.("track", "CompleteRegistration", {}, { eventID: "signup_" + j.id })
    } catch {
      // Analytics never blocks the sign-up.
    }
  }

  const handleVerifyPin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)
    try {
      const res = await signIn("pin", { email, pin, redirect: false })
      if (res?.error) {
        setError(m.invalidCode)
        setLoading(false)
        return
      }
      // Sign-up conversions (Google Ads primary goal, Meta pixel) only when this code created the
      // account: /api/signup-status reads the "signup" row auth.ts writes at creation. An existing user
      // signing in here counts as nothing. The account id is the transaction/event id, so the
      // cabinet's components/SignupConversion.tsx can never count it a second time.
      await reportNewSignup()
      sgTrack("signup_complete", { via: "pin", plan: planParam ?? undefined })
      // If the visitor picked a plan on the pricing card before registering, resume that checkout
      // instead of dropping them in the cabinet (plan param set by the landing's handleCheckout).
      if (planParam) {
        try {
          const co = await fetch("/api/stripe/create-checkout", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ plan: planParam }),
          })
          const coData = await co.json()
          if (co.ok && coData.url) {
            window.location.href = coData.url
            return
          }
        } catch { /* fall through to cabinet */ }
      }
      router.push(callbackUrl)
    } catch {
      setError(m.somethingWrong)
      setLoading(false)
    }
  }

  if (step === "pin") {
    return (
      <div className="min-h-screen flex items-center justify-center px-4" style={{ background: "linear-gradient(135deg, #ede9fe 0%, #f5f3ff 50%, #ede9fe 100%)" }}>
        {/* Blobs */}
        <div className="fixed top-10 left-10 w-64 h-64 rounded-full opacity-30 pointer-events-none" style={{ background: "radial-gradient(circle, #a78bfa, transparent)" }} />
        <div className="fixed bottom-10 right-10 w-64 h-64 rounded-full opacity-20 pointer-events-none" style={{ background: "radial-gradient(circle, #c4b5fd, transparent)" }} />

        <div className="w-full max-w-md relative z-10">
          <div className="text-center mb-6">
            <LocaleLink href="/">
              <span className="text-2xl font-bold bg-gradient-to-r from-violet-600 to-pink-500 bg-clip-text text-transparent">ItGrows.ai</span>
            </LocaleLink>
          </div>

          <div className="bg-white rounded-3xl shadow-xl p-8">
            {/* Step indicator */}
            <div className="flex items-center mb-8">
              <div className="flex flex-col items-center gap-1">
                <div className="w-9 h-9 rounded-full bg-violet-100 border-2 border-violet-300 flex items-center justify-center">
                  <svg className="w-4 h-4 text-violet-600" fill="none" viewBox="0 0 16 16"><path d="M3 8l3 3 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                </div>
                <span className="text-xs text-slate-400">{m.stepAccount}</span>
              </div>
              <div className="flex-1 h-0.5 bg-violet-300 mx-2 mb-4" />
              <div className="flex flex-col items-center gap-1">
                <div className="w-9 h-9 rounded-full bg-violet-600 flex items-center justify-center">
                  <span className="text-white text-sm font-bold">2</span>
                </div>
                <span className="text-xs font-semibold text-violet-600">{m.stepVerify}</span>
              </div>
              <div className="flex-1 h-0.5 bg-slate-200 mx-2 mb-4" />
              <div className="flex flex-col items-center gap-1">
                <div className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center">
                  <span className="text-slate-400 text-sm font-bold">3</span>
                </div>
                <span className="text-xs text-slate-400">{m.stepComplete}</span>
              </div>
            </div>

            {/* Icon — 3D volumetric envelope */}
            <div className="flex justify-center mb-4">
              <div className="relative">
                <div className="w-20 h-20 rounded-2xl flex items-center justify-center" style={{ background: "linear-gradient(145deg, #ede9fe, #ddd6fe)" }}>
                  <svg width="44" height="44" viewBox="0 0 44 44" fill="none">
                    {/* Envelope body */}
                    <rect x="4" y="12" width="36" height="26" rx="3" fill="url(#env_body)" />
                    {/* Envelope flap shadow */}
                    <path d="M4 15l18 13 18-13" fill="url(#env_flap_shadow)" opacity="0.18"/>
                    {/* Envelope flap */}
                    <path d="M4 12l18 13L40 12" stroke="url(#env_stroke)" strokeWidth="1.5" strokeLinejoin="round" fill="none"/>
                    {/* Shine */}
                    <rect x="4" y="12" width="36" height="10" rx="3" fill="url(#env_shine)" opacity="0.25"/>
                    <defs>
                      <linearGradient id="env_body" x1="4" y1="12" x2="40" y2="38" gradientUnits="userSpaceOnUse">
                        <stop stopColor="#a78bfa"/>
                        <stop offset="1" stopColor="#7c3aed"/>
                      </linearGradient>
                      <linearGradient id="env_flap_shadow" x1="4" y1="12" x2="40" y2="25" gradientUnits="userSpaceOnUse">
                        <stop stopColor="#1e0a3c"/>
                        <stop offset="1" stopColor="#1e0a3c" stopOpacity="0"/>
                      </linearGradient>
                      <linearGradient id="env_stroke" x1="4" y1="12" x2="40" y2="25" gradientUnits="userSpaceOnUse">
                        <stop stopColor="#c4b5fd"/>
                        <stop offset="1" stopColor="#ede9fe"/>
                      </linearGradient>
                      <linearGradient id="env_shine" x1="4" y1="12" x2="40" y2="22" gradientUnits="userSpaceOnUse">
                        <stop stopColor="white"/>
                        <stop offset="1" stopColor="white" stopOpacity="0"/>
                      </linearGradient>
                    </defs>
                  </svg>
                </div>
                <div className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 rounded-full border-2 border-white shadow-sm" />
              </div>
            </div>

            <h1 className="text-2xl font-bold text-[#1b1916] text-center mb-2">{m.checkEmail}</h1>
            <p className="text-slate-500 text-sm text-center mb-2">{m.codeSentTo}</p>
            <div className="flex justify-center mb-6">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-violet-200 bg-violet-50 text-violet-700 text-sm font-medium">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 16 16"><path d="M2 5l5.3 3.5a1 1 0 001.4 0L14 5M3 13h10a1 1 0 001-1V4a1 1 0 00-1-1H3a1 1 0 00-1 1v8a1 1 0 001 1z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></svg>
                {email}
              </span>
            </div>

            <form onSubmit={handleVerifyPin}>
              <p id="signup-code-label" className="text-sm font-medium text-[#1b1916] mb-3">{m.enterCode}</p>
              {/* OTP boxes: each takes the whole code too (one-time-code suggestion, paste) */}
              <div role="group" aria-labelledby="signup-code-label" className="grid grid-cols-6 gap-2 mb-5" onPaste={handleDigitPaste}>
                {digits.map((d, i) => (
                  <input
                    key={i}
                    ref={el => { digitRefs.current[i] = el }}
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    aria-label={m.digitLabel(i + 1)}
                    maxLength={7}
                    value={d}
                    onChange={e => handleDigitChange(i, e.target.value)}
                    onKeyDown={e => handleDigitKeyDown(i, e)}
                    autoFocus={i === 0}
                    className="w-full aspect-square rounded-xl border-2 text-center text-xl font-bold text-[#1b1916] transition-colors focus:outline-none focus:border-violet-500"
                    style={{ borderColor: d ? "#7c3aed" : "#e2e8f0", background: d ? "#f5f3ff" : "#f8fafc" }}
                  />
                ))}
              </div>

              {error && <p className="text-red-500 text-sm mb-3">{error}</p>}

              <button
                type="submit"
                disabled={loading || pin.length !== 6}
                className="w-full py-3.5 rounded-xl text-white text-sm font-semibold transition-all disabled:opacity-50"
                style={{ background: "linear-gradient(135deg, #7c3aed, #ec4899)" }}
              >
                {loading ? m.verifying : m.continue}
              </button>
            </form>

            {/* Timer + Resend */}
            <div className="flex items-center justify-between mt-4">
              <span className="flex items-center gap-1.5 text-xs text-slate-400">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.2"/><path d="M8 5v3.5l2 1.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></svg>
                {m.codeExpires(formatTime(timeLeft))}
              </span>
              <button
                type="button"
                onClick={handleResend}
                disabled={resending}
                className="flex items-center gap-1 text-xs font-semibold text-violet-600 hover:text-violet-500 disabled:opacity-50"
              >
                {resending ? m.resending : m.resendCode}
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 16 16"><path d="M2.5 8a5.5 5.5 0 1010.5 1.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/><polyline points="10.5,6 13.5,6 13.5,3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </button>
            </div>

            {/* Can't find box */}
            <div className="mt-5 flex items-start gap-3 bg-violet-50 border border-violet-100 rounded-xl p-4">
              <svg className="w-5 h-5 text-violet-500 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24"><path d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
              <div>
                <p className="text-sm font-semibold text-violet-700">{m.cantFind}</p>
                <p className="text-xs text-violet-500 mt-0.5">{m.checkSpam}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f3f2f1] flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <LocaleLink href="/">
            <span className="text-2xl font-bold bg-gradient-to-r from-violet-600 to-pink-500 bg-clip-text text-transparent">
              ItGrows.ai
            </span>
          </LocaleLink>
          {aiForPlan ? (
            <>
              <h1 className="text-2xl font-bold text-[#1b1916] mt-4">{m.planTitle}</h1>
              <p className="text-slate-500 text-sm mt-1">{m.planLead(prices.month, prices.setup, prices.quarter, prices.year)}</p>
            </>
          ) : fromAiCheck && aiSite ? (
            <>
              <h1 className="text-2xl font-bold text-[#1b1916] mt-4 break-words">{m.answersTitle(aiSite)}</h1>
              <p className="text-slate-500 text-sm mt-1">{m.answersLead}</p>
            </>
          ) : fromAiCheck || toGeo ? (
            <>
              <h1 className="text-2xl font-bold text-[#1b1916] mt-4">{m.reportTitle(aiSite)}</h1>
              <p className="text-slate-500 text-sm mt-1">{m.reportLead}</p>
            </>
          ) : handoff ? (
            <>
              <h1 className="text-2xl font-bold text-[#1b1916] mt-4">{m.handoffTitle}</h1>
              <p className="text-slate-500 text-sm mt-1">{rich(m.handoffLead(handoff.n), { b: (c) => <strong>{c}</strong> })}</p>
            </>
          ) : (
            <>
              <h1 className="text-2xl font-bold text-[#1b1916] mt-4">{m.defaultTitle}</h1>
              <p className="text-slate-500 text-sm mt-1">{m.defaultLead}</p>
            </>
          )}
        </div>
        <div className="bg-white border border-black/10 rounded-2xl p-8">
          {fromAiCheck && aiQuick && (
            <div className="mb-5 rounded-xl border border-violet-200 bg-violet-50 px-4 py-3 text-sm text-[#1b1916]">
              <span className="text-slate-600">{m.quickCheck}</span> <strong>{m.quickNamed(aiQuick.named, aiQuick.of)}</strong>
            </div>
          )}
          {toGeo && <GuestRewardNote where="signup" className="mb-5" />}
          {handoff && !fromAiCheck && (
            <div className="mb-5 rounded-xl border border-violet-200 bg-violet-50 p-3 flex gap-3 items-start">
              {handoff.images?.[0] && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={handoff.images[0]!} alt={m.postAlt} className="w-14 h-14 rounded-lg object-cover flex-shrink-0" />
              )}
              <div className="min-w-0">
                <div className="text-xs font-semibold text-violet-700 mb-0.5">✓ {m.postsSaved(handoff.n)}</div>
                <p className="text-xs text-slate-600">{handoff.posts[0].slice(0, 120)}{handoff.posts[0].length > 120 ? "…" : ""}</p>
              </div>
            </div>
          )}
          <div onClickCapture={() => sgTrack("signup_oauth_click")}>
            <OAuthButtons callbackUrl={callbackUrl} googleFirst={fromAiCheck || callbackUrl.startsWith("/business")} />
          </div>
          <form onSubmit={handleSendPin} className="space-y-4">
            <div>
              <label htmlFor="signup-name" className="block text-sm font-medium text-[#1b1916] mb-1.5">{m.nameLabel}</label>
              <input
                id="signup-name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={e => setName(e.target.value)}
                required
                className="w-full px-4 py-2.5 rounded-xl border border-black/10 bg-[#f3f2f1] text-[#1b1916] text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                placeholder={m.namePlaceholder}
              />
            </div>
            <div>
              <label htmlFor="signup-email" className="block text-sm font-medium text-[#1b1916] mb-1.5">{m.emailLabel}</label>
              <input
                id="signup-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                className="w-full px-4 py-2.5 rounded-xl border border-black/10 bg-[#f3f2f1] text-[#1b1916] text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                placeholder={m.emailPlaceholder}
              />
            </div>
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-violet-600 hover:bg-violet-500 text-white rounded-xl text-sm font-semibold transition-colors disabled:opacity-50"
            >
              {loading ? m.sendingCode : fromAiCheck ? m.emailMeCode : m.continueWithEmail}
            </button>
          </form>
          <p className="text-center text-sm text-slate-500 mt-6">
            {m.haveAccount}{" "}
            <LocaleLink href={fromAiCheck || toGeo ? `/login?callbackUrl=${encodeURIComponent(callbackUrl)}` : "/login"} className="text-violet-600 hover:underline font-medium">{m.signIn}</LocaleLink>
          </p>
        </div>
        <p className="text-center text-xs text-slate-400 mt-6">
          {rich(m.agree, {
            link: (c) => <Link href="/terms" className="text-violet-600 hover:underline">{c}</Link>,
            link2: (c) => <Link href="/privacy" className="text-violet-600 hover:underline">{c}</Link>,
          })}
        </p>
      </div>
    </div>
  )
}

// Server-rendered shell: the page is a client component with useSearchParams (CSR bailout),
// so this fallback IS the initial HTML paid visitors see before the JS bundle hydrates.
// Keep it a real page (logo, promise, skeleton), not a white screen.
function SignupShell() {
  const m = useT(signupNs)
  return (
    <div className="min-h-screen bg-[#f3f2f1] flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <span className="text-2xl font-bold bg-gradient-to-r from-violet-600 to-pink-500 bg-clip-text text-transparent">
            ItGrows.ai
          </span>
          {/* Shared by every variant (the LinkedIn/X trial and the AI-visibility report), so it says only
              what is true of both; the page itself says the rest once it loads. */}
          <h1 className="text-2xl font-bold text-[#1b1916] mt-4">{m.shellTitle}</h1>
          <p className="text-slate-500 text-sm mt-1">{m.shellLead}</p>
        </div>
        <div className="bg-white border border-black/10 rounded-2xl p-8">
          <div className="space-y-3">
            <div className="h-11 rounded-xl bg-[#f3f2f1] animate-pulse" />
            <div className="h-11 rounded-xl bg-[#f3f2f1] animate-pulse" />
            <div className="h-11 rounded-xl bg-violet-100 animate-pulse" />
          </div>
          <p className="text-center text-xs text-slate-400 mt-6">{m.shellLoading}</p>
        </div>
      </div>
    </div>
  )
}

export default function SignupPage() {
  return (
    <Suspense fallback={<SignupShell />}>
      <SignupForm />
    </Suspense>
  )
}
