import type {
  ChannelCatalogItem,
  Palette,
  ProductType,
  RelayCatalog,
  ServiceCatalogItem,
  TrendingIdea,
} from "@/shared/types/relay"

export const SERVICE_CATALOG: ServiceCatalogItem[] = [
  {
    id: "whop",
    name: "Whop",
    short: "W",
    color: "#ff6243",
    kind: "key",
    group: "Sell",
    main: true,
    does: "Your main store. RelayGuy creates the product and checkout link, hands buyers their files after payment, and records every sale.",
    price: "Whop’s own fee per sale (about 3% plus card processing)",
  },
  {
    id: "etsy",
    name: "Etsy",
    short: "E",
    color: "#f1641e",
    kind: "oauth",
    group: "Sell",
    comingSoon: true,
    does: "Creates listings with files and mockups, reads sales and views.",
    price: "$0.20 per listing · $15 shop setup",
  },
  {
    id: "gumroad",
    name: "Gumroad",
    short: "G",
    color: "#ff90e8",
    kind: "oauth",
    group: "Sell",
    comingSoon: true,
    does: "Creates products, reads sales, runs affiliates.",
    price: "10% per sale",
  },
  {
    id: "payhip",
    name: "Payhip",
    short: "Ph",
    color: "#5c6ac4",
    kind: "guided",
    group: "Sell",
    comingSoon: true,
    does: "No API. RelayGuy prepares files and copy; you upload with a guide.",
    price: "5% per sale",
  },
  {
    id: "kdp",
    name: "Amazon KDP",
    short: "K",
    color: "#ff9900",
    kind: "guided",
    group: "Sell",
    comingSoon: true,
    does: "No API. RelayGuy prepares print-ready files; you upload with a guide.",
    price: "Royalty-based",
  },
  {
    id: "pinterest",
    name: "Pinterest",
    short: "Pi",
    color: "#e60023",
    kind: "oauth",
    group: "Reach",
    does: "Creates boards and pins on a schedule. Also powers the small paid test ($5/day, $50 hard stop).",
    price: "Free · ads billed by Pinterest",
  },
  {
    id: "youtube",
    name: "YouTube",
    short: "Y",
    color: "#ff0033",
    kind: "oauth",
    group: "Reach",
    does: "Schedules Shorts one a day after you press Schedule on Promote.",
    price: "Free",
  },
  {
    id: "tiktok",
    name: "TikTok",
    short: "T",
    color: "#69c9d0",
    kind: "oauth",
    group: "Reach",
    does: "Posts Shorts one a day after you press Schedule on Promote.",
    price: "Free",
  },
  {
    id: "instagram",
    name: "Instagram",
    short: "Ig",
    color: "#d62976",
    kind: "oauth",
    group: "Reach",
    comingSoon: true,
    does: "Reels posting coming later. Shorts post to YouTube and TikTok.",
    price: "Free",
  },
  {
    id: "beehiiv",
    name: "beehiiv",
    short: "B",
    color: "#ffcf5a",
    kind: "key",
    group: "Leads",
    does: "Hosts your list, landing page and email sequences. Paste an API key from beehiiv Settings → API.",
    price: "Paid plan required for API",
  },
  {
    id: "convertkit",
    name: "Kit (ConvertKit)",
    short: "Kt",
    color: "#fb6970",
    kind: "oauth",
    group: "Leads",
    comingSoon: true,
    does: "Alternative list host.",
    price: "Free newsletter plan; paid plan for full API/automations",
  },
  {
    id: "stripe",
    name: "Stripe",
    short: "St",
    color: "#635bff",
    kind: "oauth",
    group: "Leads",
    comingSoon: true,
    does: "Payments on your own landing page.",
    price: "2.9% + 30¢",
  },
  {
    id: "gmail",
    name: "Gmail",
    short: "@",
    color: "#8fc9ff",
    kind: "oauth",
    group: "Outreach",
    does: "Sends your partnership emails from your own Gmail mailbox and checks new mail for replies to them.",
    price: "Free",
  },
  {
    id: "llm",
    name: "Text model (Gemini)",
    short: "Tx",
    color: "#c7b4ff",
    kind: "key",
    group: "AI (your keys)",
    does: "Your Google Gemini API key (AIza… or AQ.…). Used for Gemini embeddings (indexing your sources) and generating source summaries, pockets, structure, manuscript, listings, and emails.",
    price: "Cents per task",
  },
  {
    id: "img",
    name: "Image model",
    short: "Im",
    color: "#8fc9ff",
    kind: "key",
    group: "AI (your keys)",
    does: "Your own key from any image model provider. Covers, page graphics, pin designs.",
    price: "Cents per image",
  },
  {
    id: "higgsfield",
    name: "Higgsfield",
    short: "HF",
    color: "#ff7a59",
    kind: "key",
    group: "AI (your keys)",
    does: "Optional video provider (Wan 3.0). Shorts are made free on RelayGuy without it.",
    price: "Pay per second of video",
  },
  {
    id: "elevenlabs",
    name: "ElevenLabs",
    short: "11",
    color: "#7ee8b0",
    kind: "key",
    group: "AI (your keys)",
    comingSoon: true,
    does: "Narration for promo videos (optional; Higgsfield can generate audio).",
    price: "Cents per minute",
  },
]

export interface ServiceKeyHelp {
  url: string
  linkLabel: string
  steps: string[]
  note?: string
}

export const SERVICE_KEY_HELP: Record<string, ServiceKeyHelp> = {
  llm: {
    url: "https://aistudio.google.com/apikey",
    linkLabel: "Open Google AI Studio",
    steps: [
      "Sign in to Google AI Studio and click Create API key.",
      "Copy the key (starts with AIza… or AQ.…) and paste it above.",
      "Enable billing on the linked Google Cloud project for paid usage.",
    ],
  },
  img: {
    url: "https://aistudio.google.com/apikey",
    linkLabel: "Open Google AI Studio",
    steps: [
      "Open Google AI Studio and create or copy your Gemini API key (AIza… or AQ.…).",
      "Ensure billing is enabled so image generation requests succeed.",
      "Paste the key above and click Test and save.",
    ],
  },
  higgsfield: {
    url: "https://cloud.higgsfield.ai",
    linkLabel: "Open Higgsfield Console",
    steps: [
      "Open API Keys in the Higgsfield Console.",
      "Copy both your Key ID and Key Secret.",
      "Paste your Key ID and Secret separated by a colon (keyid:secret).",
    ],
  },
  elevenlabs: {
    url: "https://elevenlabs.io/app/settings/api-keys",
    linkLabel: "Open ElevenLabs API Keys",
    steps: [
      "Go to Profile → API Keys in ElevenLabs.",
      "Create a new key and copy the xi-… token.",
      "Paste it above and click Test and save.",
    ],
  },
}

export const TRENDING: TrendingIdea[] = []

// Note: `pages` and `price` are deprecated for TypeCard UI (TypeCard reads live `typePriceSuggestions` only).
// `sections` is actively used for Structure generation.
export const PRODUCT_TYPES: ProductType[] = [
  {
    id: "ebook",
    name: "eBook / guide",
    desc: "Chapters of method and examples. Best for teaching something.",
    pages: "60–120 pages",
    price: "$9–27",
    sections: 11,
    unit: "chapter",
  },
  {
    id: "workbook",
    name: "Workbook",
    desc: "Short lessons plus exercises and fill-in pages. Higher perceived value than an ebook.",
    pages: "40–80 pages",
    price: "$12–29",
    sections: 9,
    unit: "lesson",
  },
  {
    id: "planner",
    name: "Planner / tracker",
    desc: "Dated or undated pages with a system. The Etsy bestseller category.",
    pages: "20–60 pages",
    price: "$4–12",
    sections: 8,
    unit: "section",
  },
  {
    id: "checklist",
    name: "Checklist / cheat sheet",
    desc: "Dense and useful. Great lead magnet or low-ticket add-on.",
    pages: "1–6 pages",
    price: "$2–7",
    sections: 4,
    unit: "section",
  },
  {
    id: "templates",
    name: "Template pack",
    desc: "Reusable documents: scripts, emails, plans. Sells on specificity.",
    pages: "10–30 templates",
    price: "$9–24",
    sections: 8,
    unit: "template",
  },
  {
    id: "minicourse",
    name: "Mini-course PDF",
    desc: "Lessons with actions and a tracker. Bridges to a paid course later.",
    pages: "30–60 pages",
    price: "$19–49",
    sections: 7,
    unit: "lesson",
  },
]

export const CHANNELS: ChannelCatalogItem[] = [
  {
    id: "seo",
    name: "Marketplace search",
    needs: [],
    desc: "RelayGuy rewrites your title, tags and price from what buyers type, tests two titles for 14 days, keeps the winner.",
    did: "Title B is winning (+31% views). Switching all listings to it on Sunday.",
    nums: [
      ["Listing views", "412"],
      ["Sales", "7"],
    ],
  },
  {
    id: "pinterest",
    name: "Pinterest",
    needs: ["pinterest"],
    desc: "40 vertical pins made from your pages, covers and steps, in your brand colours, keyworded, two a day for 60 days across 4 boards.",
    did: "Pinned 14 of 40. Best pin: “The 3-zone distance rule” (1,900 impressions).",
    nums: [
      ["Impressions", "12.4k"],
      ["Clicks", "286"],
      ["Saves", "71"],
    ],
  },
  {
    id: "leads",
    name: "Lead magnet + email list",
    needs: ["beehiiv"],
    desc: "A free one-page sample, a landing page, a 5-email sequence that ends on your product, a second sequence for the next one.",
    did: "Landing page live. 5 emails scheduled. Welcome email open rate 61%.",
    nums: [
      ["Visitors", "640"],
      ["Subscribers", "118"],
      ["Sales from email", "5"],
    ],
  },
  {
    id: "relay",
    name: "RelayGuy discovery",
    needs: [],
    desc: "Your product in RelayGuy’s weekly “new products” email and storefront, credited to you.",
    did: "Featured in this Thursday’s issue (position 4 of 12).",
    nums: [
      ["Issue readers", "8,200"],
      ["Clicks", "94"],
      ["Sales", "3"],
    ],
  },
  {
    id: "affiliates",
    name: "Affiliates",
    // Phase A: Whop only (Gumroad later when Connections ships it).
    needs: ["whop"],
    // {rate} is the product's own commission.
    desc: "Turns on the affiliate programme ({rate}), writes the pitch, finds 20 creators in your niche.",
    did: "",
    nums: [
      ["Affiliates", "0"],
      ["Clicks", "0"],
      ["Sales", "0"],
    ],
  },
  {
    id: "paid",
    name: "Small paid test",
    needs: ["pinterest"],
    desc: "$5/day Pinterest Ads to your landing page, stops at $50, reports cost per lead.",
    did: "",
    nums: [
      ["Spend", "$0"],
      ["Leads", "0"],
      ["Cost / lead", "—"],
    ],
  },
]

export const PALETTES: Palette[] = [
  {
    name: "Editorial",
    cols: ["#f4f1ea", "#25262b", "#8a3b2e", "#dccdbf", "#5f6168"],
    display: "Merriweather",
    body: "Open Sans",
  },
  {
    name: "Calm",
    cols: ["#f7f6f2", "#1f2a44", "#3b7a6e", "#cfe0d8", "#6b7280"],
    display: "Fraunces",
    body: "Inter",
  },
  {
    name: "Bold",
    cols: ["#fffdf5", "#14121c", "#ffcf5a", "#ffe9b0", "#4b4563"],
    display: "Sora",
    body: "Sora",
  },
]

export const BUILD_STEPS = [
  "Sources and what you know",
  "Profitable pockets",
  "Product type",
  "Structure",
  "Manuscript",
  "Branding",
  "Ready",
]

export const PLATFORMS = ["whop", "etsy", "gumroad", "payhip", "kdp"]

export function getCatalog(): RelayCatalog {
  return {
    services: SERVICE_CATALOG,
    trending: TRENDING,
    types: PRODUCT_TYPES,
    channels: CHANNELS,
    palettes: PALETTES,
    buildSteps: BUILD_STEPS,
    platforms: PLATFORMS,
    prices: { six_months: 99, yearly: 149 },
  }
}

export function serviceById(id: string) {
  return SERVICE_CATALOG.find((item) => item.id === id)
}

export function typeById(id: string) {
  return PRODUCT_TYPES.find((item) => item.id === id)
}
