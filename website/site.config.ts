// Per-repo settings. Everything else in website/ is the shared template from
// docs template (templates/docs-fumadocs in the pipeline repo); keep repo-specific values here.
export const site = {
  name: "Signal Bits",
  repo: "mlrcbsousa/signal-bits",
  branch: "main",
  // label shown as ~/<path> in the header, lowercase like the design system
  path: "signal-bits",
  description: "A client and a server that exchange text using only two Unix signals, SIGUSR1 and SIGUSR2, one bit at a time. With tests that send real messages, and a browser visualiser of the protocol.",
  // GitHub Pages project path; overridden by DOCS_BASE_PATH (empty for a custom domain)
  basePath: process.env.DOCS_BASE_PATH ?? "/signal-bits",
  // the browser demo lives at <basePath>/demo/ (web/dist copied in by scripts/sync.mjs)
  demo: true,
  portfolio: "https://manuel.software/projects/signal-bits",
  // public URL of the site (for absolute link-preview URLs); no trailing slash
  url: process.env.SITE_URL ?? "https://mlrcbsousa.github.io/signal-bits",
  // 1200×630 link-preview card, rendered by web/scripts/og.mjs into docs/assets/
  ogImage: "assets/og.jpg",
  ogAlt: "Signal Bits: a message crossing from client to server as SIGUSR1 and SIGUSR2 signals",
};
