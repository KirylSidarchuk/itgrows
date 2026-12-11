import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Image library files on the VM. Thumbnails in the library picker are resized
    // from these rather than downloading every full-size cover.
    remotePatterns: [{ protocol: "https", hostname: "blogs.itgrows.ai", pathname: "/images/**" }],
  },
  // Retired GEO-cabinet pages (21-22 Oct 2026): their addresses keep working and land on what replaced them.
  // Not permanent, so a page can come back at one of these paths later.
  async redirects() {
    const D = "/business/dashboard"
    const AD_CLICK = [
      { type: "query" as const, key: "gclid" },
      { type: "query" as const, key: "gbraid" },
      { type: "query" as const, key: "wbraid" },
      { type: "query" as const, key: "gad_source" },
      { type: "query" as const, key: "utm_medium", value: "cpc" },
    ]
    return [
      // Personal games moved to their own domain (Kiryl bought youmoir.com, 10 Nov 2026).
      // Temporary (307) on purpose: the old address was a draft shared by link.
      { source: "/game", destination: "https://youmoir.com/", permanent: false },
      { source: "/game/:path*", destination: "https://youmoir.com/:path*", permanent: false },
      // GEO 12 (10.12.2026): bingbot got 404 on two old MagiScan 3D articles at /blog/<slug>, and the old
      // /blog/sites/magiscan-app/<slug> pages answer 500. The MagiScan blog lives on magiscan.app now; the two
      // known ones go straight to their new address, the rest to magiscan.app/blog/<slug>, which redirects on.
      {
        source: "/blog/text-to-3d-model-ai-tools-revolutionizing-creation-in-2026-fxkax4",
        destination: "https://magiscan.app/blog/soro/text-to-3d-model-ai-tools-revolutionizing-creation-in-2026-ubyj96.html",
        permanent: true,
      },
      {
        source: "/blog/how-to-create-3d-models-from-photos-in-2026-a-comprehensive-guide-e49fe8",
        destination: "https://magiscan.app/blog/soro/how-to-create-3d-models-from-photos-in-2026-a-comprehensive-guide-ulr0zt.html",
        permanent: true,
      },
      // Site audit 10.12.2026: Bing Site Explorer still lists this old MagiScan article as 404; its copy is live on magiscan.app.
      {
        source: "/blog/mobile-3d-scanner-comparison-choosing-the-best-device-for-your-2026-needs-rj336f",
        destination: "https://magiscan.app/blog/soro/mobile-3d-scanner-comparison-choosing-the-best-device-for-your-2026-needs-rj336f.html",
        permanent: true,
      },
      // Site audit 10.12.2026: two more old MagiScan articles that Bing and Google still hold as 404 here; their
      // rewritten copies are live on magiscan.app (200).
      {
        source: "/blog/how-to-scan-objects-into-3d-a-2026-guide-to-digitalizing-reality-with-magiscan-s7jod7",
        destination: "https://magiscan.app/blog/soro/how-to-scan-objects-into-3d-a-2026-guide-to-digitalizing-reality-with-magiscan-qqyj04.html",
        permanent: true,
      },
      {
        source: "/blog/image-to-3d-model-ai-conversion-revolutionizing-digital-asset-creation-in-2026-erxut7",
        destination: "https://magiscan.app/blog/soro/image-to-3d-model-ai-conversion-revolutionizing-digital-asset-creation-in-2026-3uplmb.html",
        permanent: true,
      },
      { source: "/blog/sites/magiscan-app/:slug", destination: "https://magiscan.app/blog/:slug", permanent: true },
      // 11.12.2026: a click of the AI-visibility campaign that Google sends to "/" (not to the ad's /business, as on
      // 11 Dec, 12:44) goes to /business with its query, not to the LinkedIn/X product below.
      { source: "/", has: [{ type: "query", key: "gad_campaignid", value: "24383134719" }], destination: "/business", permanent: false },
      // Ad clicks are for the LinkedIn/X product, which left "/" for /personal on 22 Oct 2026.
      { source: "/", has: [{ type: "query", key: "gclid" }], destination: "/personal", permanent: false },
      { source: "/", has: [{ type: "query", key: "gbraid" }], destination: "/personal", permanent: false },
      { source: "/", has: [{ type: "query", key: "wbraid" }], destination: "/personal", permanent: false },
      { source: "/", has: [{ type: "query", key: "gad_source" }], destination: "/personal", permanent: false },
      { source: "/", has: [{ type: "query", key: "utm_medium", value: "cpc" }], destination: "/personal", permanent: false },
      // /business merged into "/" on 22 Oct 2026 (owner's decision). Only the exact path: /business/* stays.
      // An ad click (the AI-visibility ads land on /business) is not redirected: "/" would send it on to
      // /personal by the rules above. It is served the page of "/" in place instead (rewrites below).
      { source: "/business", missing: AD_CLICK, destination: "/", permanent: true },
      { source: `${D}/tasks`, destination: `${D}/visibility`, permanent: false },
      { source: `${D}/onboarding`, destination: `${D}/visibility`, permanent: false },
      { source: `${D}/new-task`, destination: `${D}/articles`, permanent: false },
      { source: `${D}/seo`, destination: `${D}/articles`, permanent: false },
      { source: `${D}/seo/:path*`, destination: `${D}/articles`, permanent: false },
      { source: `${D}/calendar`, destination: `${D}/articles`, permanent: false },
      { source: `${D}/blog`, destination: `${D}/articles`, permanent: false },
      { source: `${D}/billing`, destination: `${D}/plan`, permanent: false },
      { source: `${D}/subscription`, destination: `${D}/plan`, permanent: false },
      { source: `${D}/linkedin`, destination: "/cabinet", permanent: false },
    ]
  },
  // Shared by link only: search engines are told to keep the page and its images out of results.
  // /partners holds the agency partner offer (PDF, German and English), sent by link in LinkedIn (26 Nov 2026).
  async headers() {
    const noindex = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }]
    // The safe set of security headers, no CSP (security norm of 27 Nov 2026, /opt/venture_os/playbooks/security.md;
    // HSTS comes from Vercel). No page of ours is framed by another site (the widget is a script), so SAMEORIGIN breaks nothing.
    const security = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    ]
    return [
      { source: "/:path*", headers: security },
      ...["/sustain/:path*", "/sustain1/:path*", "/sustain2/:path*", "/sustain3/:path*", "/sustain4/:path*", "/partners/:path*"].map((source) => ({ source, headers: noindex })),
    ]
  },
  async rewrites() {
    return {
      // /business reaches here only as an ad click (every other visit is redirected to "/" above):
      // it gets the AI-visibility page of "/" at its own address, with the ad's query kept.
      beforeFiles: [
        { source: "/business", destination: "/" },
        // The studio portfolio (public/sustain) is a plain HTML page shared by link.
        { source: "/sustain", destination: "/sustain/index.html" },
        { source: "/sustain/de", destination: "/sustain/de/index.html" },
        { source: "/sustain/en", destination: "/sustain/en/index.html" },
        // Two more takes on the studio site: a street of shop windows, and a web-design page about AI visibility.
        { source: "/sustain1", destination: "/sustain1/index.html" },
        { source: "/sustain2", destination: "/sustain2/index.html" },
        // A service map in the manner of webnetz.de, and a simply-explained page in the manner of suchhelden.de.
        { source: "/sustain3", destination: "/sustain3/index.html" },
        { source: "/sustain4", destination: "/sustain4/index.html" },
        // The owner's own song page (access by code): the page, the queue and the library live on the
        // backend server, which sends "noindex" itself. Songs are rendered by a machine that fetches jobs from it.
        { source: "/music", destination: "https://blogs.itgrows.ai/music" },
        { source: "/music/:path*", destination: "https://blogs.itgrows.ai/music/:path*" },
        // The owner's BTC forecast page (a static page on the backend server, refreshed there; it sends "noindex" itself).
        { source: "/trade", destination: "https://blogs.itgrows.ai/trade" },
      ],
      afterFiles: [
        // Serve a clean markdown alternate for each article at /blog/{slug}.md without giving up
        // the pretty URL. The dot cannot be part of a path segment in the app directory, so the
        // suffix is stripped here and handled by a normal route handler.
        { source: "/blog/:slug.md", destination: "/blog-md/:slug" },
        { source: "/business/blog/:slug.md", destination: "/business-blog-md/:slug" },
      ],
      fallback: [],
    }
  },
};

export default nextConfig;
