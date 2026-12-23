import type { Metadata } from "next"
import type { ReactNode } from "react"
import Link from "next/link"
import { GEO_PRICES, LADDER, LADDER_USD, YEAR_DISCOUNT } from "@/lib/geo-pricing"
import CompanyLine from "@/components/CompanyLine"

export const dynamic = "force-static"

// Terms of Service for both products: AI visibility (ItGrows for Business) and LinkedIn & X posts.
// This page is static and names the AI visibility plan's one price (GEO_PRICES, lib/geo-pricing.ts): the price
// test of 5-10 Nov 2026 is closed (Kiryl, 10 Nov 2026: "$499 for everyone"), which is the effective date of
// 10 Nov 2026. 22 Nov 2026: the guarantee counts on a stable question set (at least 15 questions, 3 asks,
// question-and-assistant pairs), the method the landing (geoSections work.method) and the cabinet state, and #plan says
// what the plan does not include. A new test would need the "In short" line and the #plan section reworded again.
// Refunds and taxes
// are the owner's decisions of 23 Oct 2026. Since 27 Oct 2026 (the effective date) the detailed report
// is free once an account is created, one per account and per connection; the quick check and the
// LinkedIn & X trial are free too. Since 29 Oct 2026 the cabinet has the launch-rewards wheel
// (lib/geo-promo.ts): its terms are the "Launch rewards" paragraph of the plan section (#launch-rewards).
// The same day the wheel was also offered on the website before an account (exit intent), in the same
// paragraph: once per browser and internet address, the reward kept 7 days for the account created.
// Since 30 Oct 2026 (owner's decision) the growth guarantee (#growth-guarantee): the one guarantee the
// marketing pages make. Its conditions are the owner's text, addressed to "you"; the home page, the
// pricing card, the footer, llms.txt and the cabinet's plan page link here. The same day the "In short"
// line, #no-guarantee and #liability were reworded so that the growth guarantee is their one exception.
// 21 Dec 2026 (VOS 204/205, the effective date): the ladder (audit, 90-day sprint, support; lib/geo-pricing.ts LADDER),
// the work-and-deadlines guarantee, and the growth guarantee moved onto the sprint (the next 90 days of work at no charge).
// Plans bought before that keep their prices and the terms of #plan's last part.

export const metadata: Metadata = {
  title: "Terms of Service — ItGrows.ai",
  description: "The terms for using ItGrows.ai: the AI visibility audit, the 90-day sprint and support, the guarantees, LinkedIn and X posts, payments and refunds.",
  alternates: { canonical: "https://www.itgrows.ai/terms" },
}

const YEAR_OFF = `${Math.round(YEAR_DISCOUNT * 100)}%`
const CONTACT = "kiryl@itgrows.ai"

const SECTIONS = [
  { id: "about", title: "Who we are" },
  { id: "account", title: "Your account" },
  { id: "visibility", title: "AI visibility: what you get" },
  { id: "plan", title: "AI visibility: audit, sprint and support" },
  { id: "articles", title: "AI visibility: articles on your site" },
  { id: "growth-guarantee", title: "Guarantees" },
  { id: "no-guarantee", title: "AI answers beyond the guarantees" },
  { id: "client", title: "AI visibility: what we need from you" },
  { id: "social", title: "LinkedIn & X posts" },
  { id: "payments", title: "Payments" },
  { id: "refunds", title: "Refunds" },
  { id: "use", title: "Acceptable use" },
  { id: "content", title: "Your content and ours" },
  { id: "third-parties", title: "Other companies’ services" },
  { id: "availability", title: "Availability and changes to the service" },
  { id: "termination", title: "Suspension and closing your account" },
  { id: "liability", title: "Disclaimers and limitation of liability" },
  { id: "changes", title: "Changes to these terms" },
  { id: "law", title: "Governing law" },
  { id: "contact", title: "Contact" },
] as const

type SectionId = (typeof SECTIONS)[number]["id"]

function Section({ id, children }: { id: SectionId; children: ReactNode }) {
  const n = SECTIONS.findIndex((s) => s.id === id) + 1
  return (
    <section id={id} className="scroll-mt-6">
      <h2 className="text-xl font-bold text-[#1b1916]">
        <span className="text-violet-600 mr-2">{n}.</span>
        {SECTIONS[n - 1].title}
      </h2>
      <div className="mt-3 space-y-3">{children}</div>
    </section>
  )
}

function List({ children }: { children: ReactNode }) {
  return <ul className="list-disc pl-5 space-y-1.5">{children}</ul>
}

const Mail = () => (
  <a href={`mailto:${CONTACT}`} className="text-violet-700 underline">
    {CONTACT}
  </a>
)

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#f3f2f1] text-[#1b1916]" style={{ fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
      <nav className="border-b border-black/10 px-4 sm:px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
          <Link href="/">
            <span className="text-xl font-bold bg-gradient-to-r from-violet-600 to-cyan-600 bg-clip-text text-transparent">ItGrows.ai</span>
          </Link>
          <div className="flex items-center gap-4 text-sm text-slate-500">
            <Link href="/privacy" className="hover:text-[#1b1916] transition-colors">Privacy</Link>
            <Link href="/" className="hover:text-[#1b1916] transition-colors">← Home</Link>
          </div>
        </div>
      </nav>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <p className="text-[11px] uppercase tracking-[0.14em] font-bold text-violet-700">Legal</p>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-2">Terms of Service</h1>
        <p className="text-slate-500 text-sm mt-2">
          Effective date: 21 December 2026
        </p>

        <div className="mt-8 rounded-2xl border border-black/10 bg-white overflow-hidden">
          <div className="h-1 bg-gradient-to-r from-violet-600 to-cyan-500" />
          <div className="p-5 sm:p-6">
            <p className="font-bold">In short</p>
            <ul className="mt-3 space-y-2 text-sm text-slate-700 leading-relaxed list-disc pl-5">
              <li>ItGrows has two products: AI visibility for businesses, and LinkedIn &amp; X posts for founders and companies.</li>
              <li>
                AI visibility: a quick check, a detailed report included once you create an account, an AI Visibility Audit for {LADDER_USD.audit},
                a 90-Day Sprint for {LADDER_USD.sprint} (two payments), and support after it for {LADDER_USD.support} a month ({LADDER.support.minMonths} months minimum).
                Plans bought before 21 December 2026 keep their prices and terms.
              </li>
              <li>You see every article 2 days before it goes live, and can edit or stop it.</li>
              <li>
                The sprint carries the{" "}
                <a href="#growth-guarantee" className="text-violet-700 underline">
                  guarantees of section 6
                </a>
                : deadlines in the contract, and the 90-day result. Beyond them, we do not promise any particular answer, wording or ranking in any assistant.
              </li>
              <li>LinkedIn &amp; X: posts wait in your queue, where you can edit or delete them; a 14-day free trial needs no card.</li>
              <li>Payments go through Stripe. We never see your card number. Prices are in US dollars and exclude taxes; any tax is shown at checkout.</li>
            </ul>
          </div>
        </div>

        <nav aria-label="Contents" className="mt-8">
          <p className="text-[11px] uppercase tracking-[0.14em] font-bold text-slate-500">Contents</p>
          <ol className="mt-3 grid sm:grid-cols-2 gap-x-6 gap-y-1.5 text-sm">
            {SECTIONS.map((s, i) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="text-slate-600 hover:text-violet-700 transition-colors">
                  <span className="text-slate-400 mr-1.5">{i + 1}.</span>
                  {s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="mt-12 space-y-10 text-slate-700 leading-relaxed">
          <Section id="about">
            <p>
              ItGrows.ai (“ItGrows”, “we”, “us”) is operated by <strong>Magiscan Inc.</strong>, 919 North Market Street, Wilmington, DE 19801, USA.
            </p>
            <p>We offer two products:</p>
            <List>
              <li>
                <strong>AI visibility</strong> (ItGrows for Business). We check whether ChatGPT, Claude, Gemini and Perplexity name a business when its
                buyers ask them, get the business’s website ready for AI crawlers and search indexes, write and publish articles on the business’s own
                domain, and measure again every two weeks.
              </li>
              <li>
                <strong>LinkedIn &amp; X posts.</strong> We draft posts in your voice for LinkedIn (personal profiles and Company Pages) and X, and publish
                them to the accounts you connect.
              </li>
            </List>
            <p>
              These terms apply to everyone who uses the site: the quick check, the LinkedIn &amp; X free trial and paid plans. By using ItGrows you
              agree to them. If
              you use ItGrows for a company, you confirm that you are allowed to accept these terms for it.
            </p>
          </Section>

          <Section id="account">
            <p>
              Most of the service needs an account. You can sign in with a code sent to your email, or with Google or LinkedIn. Give us accurate
              details and keep access to your email and sign-in accounts secure: you are responsible for what happens under your account.
            </p>
            <p>You must be at least 18 years old to use ItGrows.</p>
          </Section>

          <Section id="visibility">
            <p>
              <strong>The quick check</strong> runs without an account. It takes about 30 seconds: we read the public pages of the site you enter, work
              out five questions a buyer of that business would ask, and put them to ChatGPT and Perplexity with live web search. One of the answers
              is shown right away; the other answers open once you create an account. The number of quick checks per visitor per day is limited.
            </p>
            <p>
              <strong>The detailed report</strong> asks 20 buyer questions to ChatGPT, Claude, Gemini and Perplexity (once each in the free report; on the plan, three times each, every two weeks) and shows
              every answer, who is named instead of you, which sites the assistants cite, and our plan for the site. It is <strong>free</strong>: when
              you create an account we build the whole report for one site. There is one free report per account and per internet connection; for
              another site, write to us and we run it for you. The plan includes the full report for its site.
            </p>
            <p>
              Every result is a sample of what the assistants said at that moment. They can answer the same question differently the next time.
            </p>
          </Section>

          <Section id="plan">
            <p>Since 21 December 2026 AI visibility is sold as follows, each for one site:</p>
            <List>
              <li>
                <strong>AI Visibility Audit:</strong> {LADDER_USD.audit}, paid once upfront. 240 answers (20 of your customers&apos; questions, each asked 3 times to
                ChatGPT, Claude, Gemini and Perplexity), who is named instead of you and why, a 90-day plan, and a 30-minute review. If you pay for the
                sprint within {LADDER.audit.creditDays} days of paying for the audit, the audit&apos;s price is credited against the sprint.
              </li>
              <li>
                <strong>90-Day Sprint:</strong> {LADDER_USD.sprint}, paid in two equal payments: {LADDER_USD.sprintHalf} at the start and {LADDER_USD.sprintHalf} on
                day {LADDER.sprint.secondPaymentDay}. It includes the AI Visibility Audit described above, the setup of your site and its indexes (tested the way AI crawlers see it, what blocks them
                fixed with you, Bing and Google set up), up to {LADDER.sprint.articlesPerMonth} researched articles a month on your own domain, your profiles on the
                directories and sites the assistants quote, measurements on day 0, 45 and 90, and a report. The tasks and their dates are listed in
                the contract we send when the sprint starts.
              </li>
              <li>
                <strong>Support after the sprint:</strong> {LADDER_USD.support} a month, billed monthly, for at least {LADDER.support.minMonths} months. After the
                minimum it continues month to month until you stop it by email; it ends at the end of the month you have paid for.
              </li>
            </List>
            <p>
              None of them includes advertising, building or redesigning your site, reviews or paid links, a second site, or a set place in a
              particular answer.
            </p>
            <p>
              <strong>Plans bought before 21 December 2026.</strong> The plan sold until then (and still paid by its clients) costs, at its
              standard price, {GEO_PRICES.month.label} a month plus a one-time setup of {GEO_PRICES.setup.label}, {GEO_PRICES.quarter.label} every 3 months
              with no setup fee, or {GEO_PRICES.year.label} a year ({GEO_PRICES.year.perMonth} a month, {YEAR_OFF} off) with no setup fee; a client keeps the price
              shown at their checkout. Its setup gets the site ready and delivers a launch report; after that the plan includes a re-check against
              day 0 every two weeks, up to 12 researched articles a month on your own domain, and a monthly report. It has no trial period. The
              rest of this part applies to those plans.
            </p>
            <p>
              <strong>Renewal.</strong> The plan renews automatically at the end of each paid period (every month, every 3 months or every year, as
              you chose), at the same price, until you cancel. The setup is not charged again on renewal.
            </p>
            <p>
              <strong>Cancelling.</strong> You can cancel any time on the Plan page of your cabinet. The cancellation takes effect at the end of the
              period you have paid for: until then the plan keeps running, and you can take the cancellation back. Nothing is charged after that.
            </p>
            <p id="launch-rewards" className="scroll-mt-6">
              <strong>Launch rewards.</strong> After your free report, an account that has never had the plan can spin the launch-rewards wheel in
              the cabinet once. Everyone wins one of four rewards, each with the same chance, chosen by our server at the moment of the spin: free
              setup on the month-to-month plan; the first month at 50% off on the month-to-month plan; 3 months upfront with a fourth month free
              (you pay for 3 months, and the next payment is 4 months later); or a year upfront at 30% off instead of 20%. The reward is for the
              site of your report and for the way to pay it names, and it applies to the first payment of the plan if you start it within 7 days of
              the spin (the date and time are shown in your cabinet). Later payments are at your regular price. With the 3-month and yearly
              rewards, Stripe shows the time you have paid for as a trial. A reward cannot be combined with a promotion code, moved to another
              account or site, or exchanged for cash. The wheel may also be offered on our website before you create an account, once per
              browser and internet address. A reward won there is kept for 7 days from the spin and applies, under the same conditions, to the
              account you create, for the site of its free report once that report is ready. Each account gets one reward.
            </p>
          </Section>

          <Section id="articles">
            <p>
              On the plan we write articles that answer your buyers’ questions and publish them on your own domain: on your site through the access you
              give us (for example WordPress, Shopify or Webflow), or on a blog we host for you on your domain.
            </p>
            <List>
              <li>Each article is ready 2 days before its publishing date. You see it in “Your articles” in your cabinet, and we email you when new articles are ready.</li>
              <li>Until it goes live you can read it, edit it, publish it at once, or stop it. A stopped article can be taken back until its date.</li>
              <li>If you do nothing, the article is published on its date.</li>
              <li>If your WordPress site is set to receive drafts, you approve each article in WordPress instead.</li>
            </List>
          </Section>

          <Section id="growth-guarantee">
            <p>
              <strong>Work and deadlines.</strong> The tasks of the 90-Day Sprint and their dates are listed in the contract. If we miss one of
              those dates for a reason that is ours (not a missing access or answer from you), the month in which it falls is not charged: we take it
              off your next payment or, if none is due, refund that part.
            </p>
            <p>
              <strong>The 90-day result: if on day 90 AI assistants do not name you more often than on day 0, the next 90 days of work are not
              charged</strong>, on these conditions:
            </p>
            <ol className="list-decimal pl-5 space-y-1.5">
              <li>
                It applies to the 90-Day Sprint, from its start, and to plans bought before 21 December 2026 from their launch (for those, the plan
                fee is not charged from day 91 until a scheduled measurement shows more mentions than day 0; billing then resumes with the next
                billing period).
              </li>
              <li>
                It is measured with our standard measurement, on a stable set of questions: the customer questions fixed at the start (up to 20, at
                least 15; none contains your business’s name; a local business’s questions name its city and country), each asked 3 times to each
                of ChatGPT, Claude, Gemini and Perplexity, with their web search on. Every scheduled measurement uses the same questions and the same
                number of asks. They change only if you ask in writing, and then day 0 is measured again on the new set. If fewer than 15 questions can
                be set for your site, we tell you at the start and this guarantee does not apply.
              </li>
              <li>
                A question counts for an assistant when at least one of its 3 answers names your business or links to your site. The result of a
                measurement is the number of such question-and-assistant pairs (at most 80 with 20 questions). A pair an assistant did not answer in
                one of the measurements compared, for example during an outage, is left out of all of them.
              </li>
              <li>
                Day 0 is the first measurement. At day 90 we compare the average of the last two measurements up to day 90 with day 0. The guarantee
                is met if that average is higher than day 0 (if every pair already named your business on day 0, if it stays at that level).
              </li>
              <li>
                It applies if, within 14 days of the start, you provide the access and information the contract asks for, keep the site online, and do
                not block AI crawlers or remove the pages we publish.
              </li>
              <li>
                If it is not met after the sprint, we keep doing the support work for the next 90 days without charging for it. The guarantees have no
                cash value and cannot be transferred.
              </li>
            </ol>
          </Section>

          <Section id="no-guarantee">
            <p>
              ChatGPT, Claude, Gemini, Perplexity and the search engines they use are run by other companies, and they alone decide what their answers
              say. <strong>Apart from the guarantees in section 6, we do not guarantee that a particular assistant names, recommends, cites or
              links to your business in a particular answer</strong>, and we do not guarantee any particular wording, ranking, traffic, leads or sales.
            </p>
            <p>
              What we do promise is the work described in your contract or plan, the measurements it lists, and the guarantees in section 6.
            </p>
          </Section>

          <Section id="client">
            <List>
              <li>Only add sites and accounts that you own or are allowed to manage, and only give us access that you are allowed to give.</li>
              <li>Give us accurate facts about your business, products and prices, and tell us when they change.</li>
              <li>
                Review your articles. You decide what is published on your site and you are responsible for it, including the articles you let go live.
              </li>
              <li>
                Keep the access you gave us working (for example the CMS credentials or the DNS record for a hosted blog), and do the steps only you can
                do, such as confirming ownership of your site in Google Search Console or Bing Webmaster Tools.
              </li>
              <li>Your site, its hosting and the changes you or your developers make to it remain your responsibility.</li>
            </List>
          </Section>

          <Section id="social">
            <p>
              You connect your LinkedIn and X accounts through their official sign-in (OAuth). We draft posts in your voice and put them in your
              queue, each with its publishing time. Until then you can edit, reschedule or delete any of them. Posts you leave in the queue are
              published to your account at their scheduled time.
            </p>
            <p>Plans (billed monthly; annual billing is available at a discount):</p>
            <List>
              <li><strong>Personal — $49/month:</strong> one account (LinkedIn or X).</li>
              <li><strong>Duo — $99/month:</strong> any two accounts.</li>
              <li><strong>All-in — $199/month:</strong> LinkedIn personal + a LinkedIn Company Page + X personal + X company.</li>
              <li><strong>Company Pages — $99 / $149 / $299/month:</strong> one, two or unlimited companies (LinkedIn Company Page + X).</li>
            </List>
            <p>
              <strong>Free trial.</strong> Every plan starts with a 14-day free trial, and no card is needed to start it. If you do not add a card,
              the trial ends after 14 days, your access pauses and you are never charged. If you add a card, the paid plan starts when the trial ends.
            </p>
            <p>
              <strong>Renewal and cancelling.</strong> Paid plans renew automatically every month or every year until you cancel. You can cancel any
              time from the billing settings in your dashboard; your plan stays active until the end of the period you have paid for.
            </p>
            <p>
              You must follow LinkedIn’s and X’s own rules. They can limit or withdraw access to their platforms, and when they do, publishing stops
              until access is restored.
            </p>
          </Section>

          <Section id="payments">
            <p>
              All payments are processed by Stripe. Prices are in US dollars and exclude applicable taxes, such as VAT or sales tax. Any tax charged
              is shown at checkout. By buying a plan you authorise us to charge your payment method at each renewal until you cancel.
            </p>
            <p>
              Cards and invoices for the AI visibility plan are in Stripe’s billing portal, opened from your cabinet. If a payment fails, Stripe tries again; if it keeps failing, the plan may stop.
            </p>
          </Section>

          <Section id="refunds">
            <List>
              <li>
                <strong>The audit, the sprint and support:</strong> payments are not refunded once the work they pay for has started, except a
                month not charged under the work-and-deadlines guarantee (section 6).
              </li>
              <li>
                <strong>The setup (plans bought before 21 December 2026):</strong> not refundable once the setup work has started.
              </li>
              <li>
                <strong>The AI visibility plan (bought before 21 December 2026):</strong> payments are not refunded for a period that has started. Cancelling takes effect at the end
                of the period you have paid for.
              </li>
              <li>
                <strong>LinkedIn &amp; X plans:</strong> if you are not satisfied within the first 7 days of your first paid subscription, write to{" "}
                <Mail /> for a full refund. Renewals are not refunded.
              </li>
            </List>
            <p>Cancelling stops the next renewal. To ask about a payment, write to <Mail />.</p>
          </Section>

          <Section id="use">
            <p>You agree not to use ItGrows to:</p>
            <List>
              <li>publish illegal, fraudulent, defamatory, misleading or harmful content;</li>
              <li>infringe anyone’s intellectual property or other rights;</li>
              <li>send spam or mass unsolicited messages;</li>
              <li>reverse-engineer, scrape, overload or disrupt the service, or use the quick check against sites to harm them;</li>
              <li>get around usage limits or access controls;</li>
              <li>do anything else that is unlawful.</li>
            </List>
            <p>We may suspend or close accounts that break these rules.</p>
          </Section>

          <Section id="content">
            <p>
              The posts and articles we write for you, and the facts and texts you give us, belong to you. You give us the right to store, process and
              publish them as needed to provide the service you asked for.
            </p>
            <p>
              Our reports are for use in your business. The ItGrows software, site and report formats belong to us. Content written with AI can
              contain mistakes: we check it, and you review it before it goes out.
            </p>
          </Section>

          <Section id="third-parties">
            <p>
              ItGrows works with services run by other companies: the AI assistants, Google and Bing, LinkedIn, X, your website platform and Stripe.
              Their own terms apply to your use of them, and changes they make can affect what we can do. We are not responsible for their services.
            </p>
          </Section>

          <Section id="availability">
            <p>
              We work to keep ItGrows running, but we do not guarantee that it will always be available or free of errors. Maintenance and outages at
              our providers can interrupt it. We may change, add or remove features. Tools marked beta, such as the Reddit planner, may change or stop
              at any time.
            </p>
          </Section>

          <Section id="termination">
            <p>
              We may suspend or close an account that breaks these terms. You can stop using ItGrows at any time. You can delete your account from the
              settings of the LinkedIn &amp; X dashboard, or by writing to <Mail />. Deleting your account cancels all your subscriptions at once,
              trials included, and deletes your data as the{" "}
              <Link href="/privacy#retention" className="text-violet-700 underline">
                Privacy Policy
              </Link>{" "}
              describes.
            </p>
          </Section>

          <Section id="liability">
            <p>
              Except as set out in the growth guarantee (section 6), ItGrows is provided “as is”, without warranties of any kind, express or implied,
              and we do not guarantee that content will achieve any particular engagement, growth or business result.
            </p>
            <p>
              To the maximum extent permitted by law, we are not liable for any indirect, incidental, special, consequential or punitive damages,
              including loss of profits, data or business opportunity, arising from your use of the service. Our total liability for any claim is
              limited to the amount you paid us in the 12 months before the claim. Nothing in these terms limits liability that cannot be limited by law.
            </p>
          </Section>

          <Section id="changes">
            <p>
              We may update these terms. We will tell you about important changes by email or in your dashboard. If you keep using ItGrows after a
              change, you accept the updated terms.
            </p>
          </Section>

          <Section id="law">
            <p>
              These terms are governed by the laws of the State of Delaware, USA. Disputes shall be resolved through binding arbitration or the courts
              of competent jurisdiction in Delaware.
            </p>
          </Section>

          <Section id="contact">
            <p>
              Questions about these terms: <Mail />
              <br />
              Magiscan Inc., 919 North Market Street, Wilmington, DE 19801, USA
            </p>
          </Section>
        </div>
      </main>

      <footer className="border-t border-black/10 px-4 sm:px-6 py-8 text-center text-slate-500 text-sm" style={{ backgroundColor: "#ebe9e5" }}>
        <p>
          © 2026 ItGrows.ai ·{" "}
          <Link href="/privacy" className="hover:text-[#1b1916]">Privacy Policy</Link> ·{" "}
          <Link href="/terms" className="hover:text-[#1b1916]">Terms of Service</Link>
        </p>
        <CompanyLine className="mt-2" />
      </footer>
    </div>
  )
}
