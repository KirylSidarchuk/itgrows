// The founder's booking page (Kiryl, 29 Nov 2026: «вот ссылка на мой календли… используй ее, чтобы пошли звонки»).
// Calls are 30 minutes. Every link carries where it came from, so Calendly shows which door brought the call.
export const CALL_URL = "https://calendly.com/kiryl-sidarchuk/itgrows"
export const CALL_MINUTES = 30

export function callUrl(source: string, medium = "site"): string {
  const u = new URL(CALL_URL)
  u.searchParams.set("utm_source", source)
  u.searchParams.set("utm_medium", medium)
  return u.toString()
}
