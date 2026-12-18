// Canvas-ready crisp brand logo renderer for public AI Wrapped PNG exports
// Supports 46+ authentic vector brand marks + clean monogram fallback for any custom tool.

const BRANDS = {
  codex: {
    label: "Codex",
    bg: "#10A37F",
    fg: "#FFFFFF",
    paths: `<path d="M22.28 9.82a5.98 5.98 0 0 0-.52-4.91 6.05 6.05 0 0 0-6.51-2.9A6.07 6.07 0 0 0 4.98 4.18a5.98 5.98 0 0 0-4 2.9 6.05 6.05 0 0 0 .74 7.1 5.98 5.98 0 0 0 .51 4.91 6.05 6.05 0 0 0 6.51 2.9A5.98 5.98 0 0 0 13.26 24a6.06 6.06 0 0 0 5.77-4.21 5.99 5.99 0 0 0 4-2.9 6.06 6.06 0 0 0-.75-7.07zm-9.02 12.61a4.48 4.48 0 0 1-2.88-1.04l.14-.08 4.78-2.76a.8.8 0 0 0 .39-.68v-6.74l2.02 1.17a.07.07 0 0 1 .04.05v5.58a4.5 4.5 0 0 1-4.49 4.5zM3.6 18.3a4.47 4.47 0 0 1-.54-3.01l.14.09 4.78 2.76a.77.77 0 0 0 .78 0l5.84-3.37v2.33a.08.08 0 0 1-.03.06L9.74 19.95a4.5 4.5 0 0 1-6.14-1.65zM2.34 7.9a4.49 4.49 0 0 1 2.37-1.97V11.6a.77.77 0 0 0 .39.68l5.81 3.35-2.02 1.17a.08.08 0 0 1-.07 0l-4.83-2.79A4.5 4.5 0 0 1 2.34 7.9zm16.6 3.86-5.84-3.39 2.02-1.16a.08.08 0 0 1 .07 0l4.83 2.79a4.49 4.49 0 0 1-.68 8.1v-5.67a.79.79 0 0 0-.4-.67zm2.01-3.02-.14-.09-4.77-2.78a.78.78 0 0 0-.79 0L9.41 9.23V6.9a.07.07 0 0 1 .03-.06l4.83-2.79a4.5 4.5 0 0 1 6.68 4.66zM8.31 12.86l-2.02-1.16a.08.08 0 0 1-.04-.06V6.07a4.5 4.5 0 0 1 7.38-3.45l-.14.08-4.78 2.76a.8.8 0 0 0-.4.68zm1.1-2.37 2.6-1.5 2.6 1.5v3l-2.6 1.5-2.6-1.5z"/>`,
  },
  claude: {
    label: "Claude",
    bg: "#D97757",
    fg: "#FFF6EE",
    paths: `<path d="M12 2.2 13.7 8.4l4.8-4.3-2.2 6 6.2-1.1-5.2 3.8 5.8 2.6-6.3.6 3.4 5.4-5.4-3.4-.6 6.3-2.6-5.8-3.8 5.2 1.1-6.2-6 2.2 4.3-4.8L2.2 12l6.2-1.7-4.3-4.8 6 2.2-1.1-6.2 3.8 5.2z"/>`,
  },
  cursor: {
    label: "Cursor",
    bg: "#18181B",
    fg: "#FFFFFF",
    paths: `<path d="M12 2 3.5 6.8v10.4L12 22l8.5-4.8V6.8L12 2zm0 2.3 6.2 3.5-6.2 3.6-6.2-3.6L12 4.3zm-6.5 5.4 5.5 3.2v6.4l-5.5-3.1V9.7zm13 0v6.5L13 19.3v-6.4l5.5-3.2z"/>`,
  },
  antigravity: {
    label: "Gemini",
    bg: "#1A73E8",
    fg: "#FFFFFF",
    paths: `<path d="M12 2c.6 5.2 4.8 9.4 10 10-5.2.6-9.4 4.8-10 10-.6-5.2-4.8-9.4-10-10 5.2-.6 9.4-4.8 10-10z"/>`,
  },
  windsurf: {
    label: "Windsurf",
    bg: "#09B6A2",
    fg: "#042F2E",
    paths: `<path d="M4 17c3.5-7 7.5-10 14-10-1.5 3.5-1.5 6.5 0 10-4.5 0-8.5 1-14 0z"/>`,
  },
  openclaw: {
    label: "OpenClaw",
    bg: "#EF4444",
    fg: "#FFFFFF",
    paths: `<path d="M6.5 4.5C4 7.5 3.5 11.5 5 15c1 2.2 3.2 4 6 4.5-1.6-2-2.2-4.4-1.6-7 .6-2.7 2.2-4.7 4-6.2-1.8-.3-4.5-1-6.9-1.8zm11 0c-2.4.8-5.1 1.5-6.9 1.8 1.8 1.5 3.4 3.5 4 6.2.6 2.6 0 5-1.6 7 2.8-.5 5-2.3 6-4.5 1.5-3.5 1-7.5-1.5-10.5z"/>`,
  },
  grok: {
    label: "Grok",
    bg: "#18181B",
    fg: "#FFFFFF",
    paths: `<path d="M18.9 4.5 5.1 19.5h2.7L21.6 4.5h-2.7zM6.2 7.2a5.8 5.8 0 1 0 9.6 6.4l-1.9-1.1a3.6 3.6 0 1 1-4.8-4.7l-1.9-1.1a5.7 5.7 0 0 0-1 .5z"/>`,
  },
  browser: {
    label: "Browser",
    bg: "#D97757",
    fg: "#FFFFFF",
    paths: `<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3.5 9.5h17M3.5 14.5h17M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18" fill="none" stroke="currentColor" stroke-width="1.6"/>`,
  },
  qa: {
    label: "QA",
    bg: "#45FFAC",
    fg: "#042F2E",
    paths: `<rect x="3" y="4" width="18" height="14" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m8.5 11 2.3 2.3 4.7-4.8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  computeruse: {
    label: "Comp Use",
    bg: "#0284C7",
    fg: "#FFFFFF",
    paths: `<rect x="3" y="4" width="18" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 20h8M12 16v4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="m10 8 4.5 2.6-1.8.6-.6 1.8L10 8z"/>`,
  },
  ios: {
    label: "iOS Sim",
    bg: "#334155",
    fg: "#FFFFFF",
    paths: `<path d="M16.4 12.6c0-2.1 1.7-3.2 1.8-3.2-1-1.4-2.5-1.6-3-1.7-1.3-.1-2.5.8-3.1.8-.6 0-1.6-.7-2.7-.7-1.4 0-2.7.8-3.4 2-1.4 2.5-.4 6.2 1 8.2.7 1 1.5 2.1 2.6 2 1 0 1.4-.7 2.7-.7 1.2 0 1.6.7 2.7.6 1.1 0 1.8-1 2.5-2 .8-1.1 1.1-2.2 1.1-2.3 0 0-2.2-.8-2.2-3zm-2.1-6.2c.6-.7 1-1.7.9-2.7-.9 0-1.9.6-2.5 1.3-.5.6-1 1.6-.9 2.6 1 .1 2-.5 2.5-1.2z"/>`,
  },
  chrome: {
    label: "Chrome",
    bg: "#FFFFFF",
    fg: "#FFFFFF",
    paths: `<circle cx="12" cy="12" r="4" fill="#4285f4"/><path d="M12 2a10 10 0 0 1 8.66 5H12a5 5 0 0 0-4.33 2.5L4.7 4.3A10 10 0 0 1 12 2z" fill="#ea4335"/><path d="M3.34 7A10 10 0 0 0 12 22l4.33-7.5A5 5 0 0 1 7.67 14.5L3.34 7z" fill="#34a853"/><path d="M20.66 7H12a5 5 0 0 1 4.33 7.5L12 22a10 10 0 0 0 8.66-15z" fill="#fbbc05"/>`,
  },
  agentbrowser: {
    label: "Agent B",
    bg: "#38E8FF",
    fg: "#062235",
    paths: `<rect x="3" y="4" width="18" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="7" cy="8" r="1"/><circle cx="10.5" cy="8" r="1"/><path d="M7 14.5h10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`,
  },
  hyperframes: {
    label: "HyperFrames",
    bg: "#D8FF3E",
    fg: "#0B0B0F",
    paths: `<rect x="3" y="4" width="18" height="16" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 4v16M16 4v16M3 9h5M16 9h5M3 15h5M16 15h5" stroke="currentColor" stroke-width="1.6"/><polygon points="10.5,9.2 14.5,12 10.5,14.8"/>`,
  },
  figma: {
    label: "Figma",
    bg: "#1E1E24",
    fg: "#FFFFFF",
    paths: `<path d="M8.5 2h3.5v6.5H8.5a3.25 3.25 0 0 1 0-6.5z" fill="#f24e1e"/><path d="M12 2h3.5a3.25 3.25 0 0 1 0 6.5H12V2z" fill="#ff7262"/><path d="M12 8.5h3.5a3.25 3.25 0 1 1 0 6.5H12V8.5z" fill="#1abcfe"/><path d="M8.5 8.5H12V15H8.5a3.25 3.25 0 0 1 0-6.5z" fill="#a259ff"/><path d="M8.5 15H12v3.25a3.25 3.25 0 1 1-3.5-3.25z" fill="#0acf83"/>`,
  },
  flora: {
    label: "Flora",
    bg: "#4A044E",
    fg: "#F0ABFC",
    paths: `<circle cx="12" cy="7" r="3.2"/><circle cx="16.8" cy="10.5" r="3.2"/><circle cx="15" cy="16.2" r="3.2"/><circle cx="9" cy="16.2" r="3.2"/><circle cx="7.2" cy="10.5" r="3.2"/><circle cx="12" cy="12" r="2.2" fill="#0b0b0f"/>`,
  },
  riverside: {
    label: "Riverside",
    bg: "#7C3AED",
    fg: "#FFFFFF",
    paths: `<path d="M4 10c2-3 4-3 6 0s4 3 6 0 4-3 4 0v6c-2 3-4 3-6 0s-4-3-6 0-4 3-4 0v-6z"/>`,
  },
  elevenlabs: {
    label: "ElevenLabs",
    bg: "#FFFFFF",
    fg: "#0B0B0F",
    paths: `<rect x="7" y="4" width="3.5" height="16" rx="1"/><rect x="13.5" y="4" width="3.5" height="16" rx="1"/>`,
  },
  suno: {
    label: "Suno",
    bg: "#F97316",
    fg: "#FFFFFF",
    paths: `<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M7.5 12c1.5-3 3-3 4.5 0s3 3 4.5 0" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>`,
  },
  mobbin: {
    label: "Mobbin",
    bg: "#18181B",
    fg: "#FFFFFF",
    paths: `<path d="M3 17V7l4.5 5L12 7v10M15.5 7h2.8a2.7 2.7 0 0 1 0 5.4h-2.8V7zm0 5.4h3.2a2.3 2.3 0 0 1 0 4.6h-3.2v-4.6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>`,
  },
  screenstudio: {
    label: "Screen Studio",
    bg: "#4F46E5",
    fg: "#FFFFFF",
    paths: `<circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="12" cy="12" r="3.2" fill="#ff4d6d"/>`,
  },
  capcut: {
    label: "CapCut",
    bg: "#FFFFFF",
    fg: "#0B0B0F",
    paths: `<path d="M4 7.5 19.5 16.5M4 16.5 19.5 7.5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><rect x="3.5" y="6" width="8" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/>`,
  },
  github: {
    label: "GitHub",
    bg: "#18181B",
    fg: "#FFFFFF",
    paths: `<path d="M12 .5A11.5 11.5 0 0 0 8.36 22.9c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.2 1.77 1.2 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.7 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.43-2.7 5.4-5.26 5.69.41.36.78 1.06.78 2.13v3.16c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5z"/>`,
  },
  git: {
    label: "Git",
    bg: "#F05032",
    fg: "#FFFFFF",
    paths: `<circle cx="7" cy="6" r="2.2"/><circle cx="7" cy="18" r="2.2"/><circle cx="17" cy="10" r="2.2"/><path d="M7 8.2v7.6M17 12.2c0 3-4 4-10 4" fill="none" stroke="currentColor" stroke-width="2.2"/>`,
  },
  vercel: {
    label: "Vercel",
    bg: "#000000",
    fg: "#FFFFFF",
    paths: `<polygon points="12,4 21,19.5 3,19.5"/>`,
  },
  neon: {
    label: "Neon",
    bg: "#00E599",
    fg: "#052E16",
    paths: `<path d="M5 18V6h2.8l7.4 8.2V6H18v12h-2.8L7.8 9.8V18H5z"/>`,
  },
  supabase: {
    label: "Supabase",
    bg: "#3ECF8E",
    fg: "#052E16",
    paths: `<path d="M13.5 3 5.2 13.4c-.5.6 0 1.6.8 1.6h5.5l-.9 6 8.2-10.4c.5-.6 0-1.6-.8-1.6h-5.5l1-6z"/>`,
  },
  sentry: {
    label: "Sentry",
    bg: "#362D59",
    fg: "#FFFFFF",
    paths: `<path d="M13.3 4.3a1.5 1.5 0 0 0-2.6 0L3.4 17a1.5 1.5 0 0 0 1.3 2.2h3.7v-2H5.6l5.9-10.2 1.8 3.1a8 8 0 0 1 3.9 6.9v2.2h2.1a1.5 1.5 0 0 0 1.3-2.2L13.3 4.3zm-3.1 8.8A4.8 4.8 0 0 1 13.7 17h-2a2.8 2.8 0 0 0-2.1-2.7l.6-1.2z"/>`,
  },
  sanity: {
    label: "Sanity",
    bg: "#F03E2F",
    fg: "#FFFFFF",
    paths: `<path d="M16.5 8.5c-.4-1.8-2.1-2.8-4.5-2.8-2.6 0-4.4 1.2-4.4 3 0 1.6 1.2 2.4 3.5 2.9l2.1.4c2.8.6 4.4 1.8 4.4 4 0 2.6-2.3 4.3-5.6 4.3-3.5 0-5.7-1.6-6.2-4.2l2.6-.5c.4 1.6 1.6 2.5 3.6 2.5 1.8 0 3-.8 3-2 0-1.1-.8-1.7-2.6-2.1l-2.2-.5c-2.7-.6-4.1-1.9-4.1-4.1 0-2.7 2.3-4.5 5.8-4.5 3.3 0 5.4 1.4 5.9 3.6l-1.3.4z"/>`,
  },
  clerk: {
    label: "Clerk",
    bg: "#6C47FF",
    fg: "#FFFFFF",
    paths: `<circle cx="12" cy="12" r="4.2"/><path d="M12 3a9 9 0 1 0 6.4 15.4l-2.1-2.1A6 6 0 1 1 12 6V3z"/>`,
  },
  stripe: {
    label: "Stripe",
    bg: "#635BFF",
    fg: "#FFFFFF",
    paths: `<path d="M11.3 9.2c0-.8.7-1.1 1.7-1.1 1.5 0 3.3.5 4.8 1.3V5.1C16.2 4.4 14.6 4 13 4c-3.9 0-6.5 2-6.5 5.4 0 5.2 7.2 4.4 7.2 6.6 0 .9-.8 1.2-1.9 1.2-1.7 0-3.8-.7-5.5-1.7v4.4c1.9.8 3.8 1.2 5.5 1.2 4 0 6.7-2 6.7-5.4 0-5.6-7.2-4.6-7.2-6.5z"/>`,
  },
  launchdarkly: {
    label: "LaunchDarkly",
    bg: "#3B82F6",
    fg: "#FFFFFF",
    paths: `<path d="M6 17.5 17.5 6M10 6h7.5v7.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="7" cy="17" r="2.2"/>`,
  },
  jam: {
    label: "Jam",
    bg: "#EC4899",
    fg: "#FFFFFF",
    paths: `<path d="M8 6h8v7a4 4 0 0 1-8 0V6z"/><rect x="7" y="4" width="10" height="2.4" rx="1"/>`,
  },
  railway: {
    label: "Railway",
    bg: "#18181B",
    fg: "#FFFFFF",
    paths: `<path d="M4.5 14.5h15v2.2h-15zM6 12c.8-4 4-6.5 8.5-6.5 2.4 0 4.3.7 5.2 1.8-.8 2.8-3 4.7-6.2 4.7H6z"/>`,
  },
  metabase: {
    label: "Metabase",
    bg: "#509EE3",
    fg: "#FFFFFF",
    paths: `<circle cx="7" cy="16" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="17" cy="8" r="1.8"/><circle cx="7" cy="11" r="1.4" opacity=".6"/><circle cx="12" cy="16.5" r="1.4" opacity=".6"/><circle cx="17" cy="13" r="1.4" opacity=".6"/>`,
  },
  chatprd: { label: "ChatPRD", bg: "#7C3AED", src: "./assets/logos/chatprd.svg", padRatio: 0.14 },
  cxo: {
    label: "CXO.dev",
    bg: "#1B1B18",
    fg: "#FAFAF8",
    vb: "0 0 113.335 113.335",
    padRatio: 0.22,
    paths: `<path transform="translate(113.335 0) scale(-1 1)" d="M 24.286 0 L 27.41 0 C 37.673 0 46.829 6.452 50.281 16.118 L 64.763 56.667 L 81.062 11.031 C 83.424 4.416 89.69 0 96.714 0 C 105.893 0 113.335 7.441 113.335 16.621 L 113.335 96.714 C 113.335 105.893 105.893 113.335 96.714 113.335 C 89.69 113.335 83.424 108.919 81.062 102.304 L 64.763 56.667 L 50.281 97.217 C 46.829 106.883 37.673 113.335 27.41 113.335 L 24.286 113.335 C 10.873 113.335 0 102.461 0 89.049 L 0 24.286 C 0 10.873 10.873 0 24.286 0 Z" fill="currentColor" fill-rule="nonzero"/>`,
  },
  linear:  { label: "Linear",  bg: "#1E1B4B", src: "./assets/logos/linear.svg", padRatio: 0.14 },
  notion:  { label: "Notion",  bg: "#FFFFFF", src: "./assets/logos/notion.png", padRatio: 0.12 },
  granola: { label: "Granola", bg: "#FFFFFF", src: "./assets/logos/granola.png", padRatio: 0.10 },
  slack: {
    label: "Slack",
    bg: "#23192D",
    fg: "#FFFFFF",
    paths: `<path d="M6 15a2 2 0 1 1-2-2h2v2zm1 0a2 2 0 1 1 4 0v5a2 2 0 1 1-4 0v-5z" fill="#e01e5a"/><path d="M9 6a2 2 0 1 1 2-2v2H9zm0 1a2 2 0 1 1 0 4H4a2 2 0 1 1 0-4h5z" fill="#36c5f0"/><path d="M18 9a2 2 0 1 1 2 2h-2V9zm-1 0a2 2 0 1 1-4 0V4a2 2 0 1 1 4 0v5z" fill="#2eb67d"/><path d="M15 18a2 2 0 1 1-2 2v-2h2zm0-1a2 2 0 1 1 0-4h5a2 2 0 1 1 0 4h-5z" fill="#ecb22e"/>`,
  },
  relay: {
    label: "Relay",
    bg: "#2DD4BF",
    fg: "#042F2E",
    paths: `<path d="M5 12h11M12 7l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  heymarvin: {
    label: "HeyMarvin",
    bg: "#F59E0B",
    fg: "#FFFFFF",
    paths: `<path d="M4.5 17.5V6.5l4 5.5 3.5-5.5 3.5 5.5 4-5.5v11" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>`,
  },
  attio: {
    label: "Attio",
    bg: "#FFFFFF",
    fg: "#0B0B0F",
    paths: `<path d="M12 4.5 4.8 19h3.4l1.5-3.2h4.6l1.5 3.2h3.4L12 4.5zm-1.1 8.6L12 10.6l1.1 2.5h-2.2z"/>`,
  },
  kit: {
    label: "Kit",
    bg: "#FB6970",
    fg: "#FFFFFF",
    paths: `<path d="M6.5 5v14M17 5l-7 7 7.5 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  x: {
    label: "X",
    bg: "#000000",
    fg: "#FFFFFF",
    paths: `<path d="M17.5 4h2.8l-6.1 7 7.2 9h-5.6l-4.4-5.7L6.4 20H3.6l6.5-7.4L3.2 4H9l4 5.2L17.5 4zm-1 14.3h1.5L8.2 5.6H6.6l9.9 12.7z"/>`,
  },
  gdrive: {
    label: "Drive",
    bg: "#FFFFFF",
    fg: "#FFFFFF",
    paths: `<path d="M8.5 3.5h7l5.8 10h-7L8.5 3.5z" fill="#fbbc05"/><path d="M2.7 13.5 8.5 3.5 12 9.5l-5.8 10-3.5-6z" fill="#34a853"/><path d="M6.2 19.5h11.6l3.5-6H9.7l-3.5 6z" fill="#4285f4"/>`,
  },
  family: {
    label: "Family",
    bg: "#E11D48",
    fg: "#FFFFFF",
    paths: `<path d="M3.5 11.5 12 4.5l8.5 7M6 10v9h12v-9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M10 19v-5h4v5" fill="none" stroke="currentColor" stroke-width="1.8"/>`,
  },
};

export const TOOL_NAME_TO_KEY = {
  "Codex": "codex",
  "OpenAI Codex": "codex",
  "Claude Code": "claude",
  "Claude": "claude",
  "Cursor": "cursor",
  "Antigravity": "antigravity",
  "Gemini": "antigravity",
  "Gemini CLI": "antigravity",
  "Windsurf": "windsurf",
  "OpenClaw": "openclaw",
  "Grokbot": "grok",
  "Grok": "grok",
  "Claude Browser": "browser",
  "QA Harness": "qa",
  "Computer Use": "computeruse",
  "iOS Simulator": "ios",
  "Chrome DevTools": "chrome",
  "Chrome": "chrome",
  "Agent Browser": "agentbrowser",
  "HyperFrames": "hyperframes",
  "Figma": "figma",
  "Flora": "flora",
  "Riverside": "riverside",
  "ElevenLabs": "elevenlabs",
  "Suno": "suno",
  "Mobbin": "mobbin",
  "Screen Studio": "screenstudio",
  "CapCut": "capcut",
  "GitHub": "github",
  "Git": "git",
  "Git / GitHub": "github",
  "Vercel": "vercel",
  "Neon": "neon",
  "Supabase": "supabase",
  "Sentry": "sentry",
  "Sanity": "sanity",
  "Clerk": "clerk",
  "Stripe": "stripe",
  "LaunchDarkly": "launchdarkly",
  "Jam": "jam",
  "Railway": "railway",
  "Metabase": "metabase",
  "ChatPRD": "chatprd",
  "CXO.dev": "cxo",
  "Linear": "linear",
  "Notion": "notion",
  "Slack": "slack",
  "Relay": "relay",
  "Granola": "granola",
  "HeyMarvin": "heymarvin",
  "Attio": "attio",
  "Kit": "kit",
  "X": "x",
  "Google Drive": "gdrive",
  "Family Library": "family",
};

export function matchToolKey(name) {
  if (!name) return null;
  if (TOOL_NAME_TO_KEY[name]) return TOOL_NAME_TO_KEY[name];
  const low = String(name).toLowerCase();
  if (low.includes("claude") || low.includes("anthropic")) return "claude";
  if (low.includes("codex") || low.includes("openai") || low.includes("gpt")) return "codex";
  if (low.includes("cursor")) return "cursor";
  if (low.includes("gemini") || low.includes("antigravity") || low.includes("google")) return "antigravity";
  if (low.includes("windsurf")) return "windsurf";
  if (low.includes("github")) return "github";
  if (low === "git" || low.startsWith("git ")) return "git";
  if (low.includes("figma")) return "figma";
  if (low.includes("linear")) return "linear";
  if (low.includes("vercel")) return "vercel";
  if (low.includes("slack")) return "slack";
  if (low.includes("notion")) return "notion";
  if (low.includes("stripe")) return "stripe";
  if (low.includes("supabase")) return "supabase";
  if (low.includes("sentry")) return "sentry";
  if (low.includes("sanity")) return "sanity";
  if (low.includes("neon")) return "neon";
  if (low.includes("clerk")) return "clerk";
  if (low.includes("chatprd")) return "chatprd";
  if (low.includes("cxo")) return "cxo";
  if (low.includes("chrome")) return "chrome";
  if (low.includes("granola")) return "granola";
  if (low.includes("hyperframes")) return "hyperframes";
  if (low.includes("elevenlabs")) return "elevenlabs";
  if (low.includes("suno")) return "suno";
  if (low.includes("riverside")) return "riverside";
  if (low.includes("family")) return "family";
  return null;
}

export function providerToBrandKey(provider) {
  return matchToolKey(provider);
}

const imgCache = new Map();

function loadOne(key) {
  if (imgCache.has(key)) return imgCache.get(key);
  const spec = BRANDS[key];
  if (!spec) return Promise.resolve(null);
  const p = new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    if (spec.src) {
      img.src = spec.src;
    } else {
      const resolvedPaths = spec.paths.replaceAll("currentColor", spec.fg || "#FFFFFF");
      const vb = spec.vb || "0 0 24 24";
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="128" height="128" fill="${spec.fg || "#FFFFFF"}">${resolvedPaths}</svg>`;
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    }
  });
  imgCache.set(key, p);
  return p;
}

export async function preloadBrandLogos(keys = Object.keys(BRANDS)) {
  const entries = await Promise.all(keys.map(async (k) => [k, await loadOne(k)]));
  return Object.fromEntries(entries);
}

export function getBrandSpec(key) {
  return BRANDS[key] || null;
}

const MONO_PAL = ["#FF3707", "#1A22D6", "#E7A92C", "#3AAF94", "#1B1B18"];

export function drawBrandTile(ctx, logos, keyOrName, x, y, size, opts = {}) {
  const key = BRANDS[keyOrName] ? keyOrName : matchToolKey(keyOrName);
  const spec = key ? BRANDS[key] : null;
  const {
    border = "#1B1B18",
    borderWidth = 3,
    shadow = null,
    shadowOff = 4,
    bgOverride = null,
  } = opts;

  if (shadow) {
    ctx.fillStyle = shadow;
    ctx.fillRect(x + shadowOff, y + shadowOff, size, size);
  }

  if (spec) {
    ctx.fillStyle = bgOverride || spec.bg;
    ctx.fillRect(x, y, size, size);
    const img = logos[key];
    if (img && img.naturalWidth > 0) {
      const pad = Math.round(size * (spec.padRatio ?? 0.18));
      const inner = size - pad * 2;
      const ar = img.naturalWidth / img.naturalHeight;
      let dw = inner, dh = inner;
      if (ar > 1) dh = inner / ar;
      else if (ar < 1) dw = inner * ar;
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(img, x + (size - dw) / 2, y + (size - dh) / 2, dw, dh);
      ctx.restore();
    }
  } else {
    // Crisp monogram fallback for any custom local tool
    const txt = String(keyOrName || "AI").trim();
    const hash = [...txt].reduce((a, c) => a + c.charCodeAt(0), 0);
    const bg = bgOverride || MONO_PAL[hash % MONO_PAL.length];
    const fg = bg === "#E7A92C" || bg === "#3AAF94" ? "#1B1B18" : "#FAFAF8";
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, size, size);
    const mono = txt.split(/[\s\-_/]+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase().slice(0, 2) || "AI";
    ctx.fillStyle = fg;
    ctx.font = `700 ${Math.round(size * 0.44)}px "JetBrains Mono", monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(mono, x + size / 2, y + size / 2 + 1);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
  }

  if (border && borderWidth > 0) {
    ctx.strokeStyle = border;
    ctx.lineWidth = borderWidth;
    ctx.strokeRect(x, y, size, size);
  }
}
