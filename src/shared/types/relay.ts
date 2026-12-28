export type SubscriptionPlan = "six_months" | "yearly"
export type UserRole = "user" | "admin"
export type BuildMode = "guided" | "fast"
export type ProductStage = "build" | "publish" | "distribute" | "paused"
export type StepStatus = "todo" | "running" | "review" | "quality_gate" | "gate" | "done"
export type SectionStatus = "todo" | "live" | "done"
export type SourceKind = "file" | "youtube" | "instagram" | "web"
export type ServiceKind = "oauth" | "key" | "guided"
export type PartnerStatus =
  | "queued"
  | "sent"
  | "replied"
  | "interested"
  | "declined"
  | "partnered"
export type PartnerPlatform = "youtube" | "instagram" | ""

export interface ServiceCatalogItem {
  id: string
  name: string
  short: string
  color: string
  kind: ServiceKind
  group: string
  main?: boolean
  /** When true, Connections shows Coming soon and blocks connect. */
  comingSoon?: boolean
  does: string
  price: string
}

export interface TrendingIdea {
  title: string
  stats: string
}

export interface ProductType {
  id: string
  name: string
  desc: string
  pages: string
  price: string
  sections: number
  unit: string
}

export interface TypePriceSuggestion {
  price: string
  median?: number | null
  pages?: string | null
  rationale?: string | null
  source?: string | null
  sections?: number | null
  scaledDown?: boolean | null
  recommended?: boolean
}

export interface FastEstimateResponse {
  usd: number | null
}

export type FastReopenStep = "pocket" | "type"

export interface ProductSelectionResponse {
  id: string
  type: string | null
  pocketId: string | null
  cur: number
  stepStatus: StepStatus
}

export interface ChannelCatalogItem {
  id: string
  name: string
  needs: string[]
  desc: string
  did: string
  nums: [string, string][]
}

export interface Palette {
  name: string
  cols: string[]
  display: string
  body: string
}

export interface RelayCatalog {
  services: ServiceCatalogItem[]
  trending: TrendingIdea[]
  types: ProductType[]
  channels: ChannelCatalogItem[]
  palettes: Palette[]
  buildSteps: string[]
  platforms: string[]
  prices: { six_months: number; yearly: number }
}

export interface InstagramCoverage {
  status: "complete" | "partial" | "unknown"
  postPageCaptionsRead?: number | null
  knownPostPageCaptionsRead?: number | null
  readySourcesCount: number
  knownSourcesCount: number
  multipleSources: boolean
}

export interface YoutubeMissingVideo {
  videoId: string
  title: string
  reason: string
}

export interface YoutubeCoverage {
  isChannel: boolean
  videosChecked: number
  videosWithText: number
  captionedVideos: number
  transcribedVideos: number
  missingVideos: YoutubeMissingVideo[]
  warnings: string[]
}

export interface SourceItem {
  id: string
  kind: SourceKind
  name: string
  url?: string
  size?: number
  status?: string
  error?: string
  youtubeCoverage?: YoutubeCoverage | null
  file?: File
}

export interface SourceProfile {
  read: {
    videos: number
    docs: number
    posts?: number | null
    passages: number
    videosChecked?: number | null
    videosCaptioned?: number | null
    videosTranscribed?: number | null
  }
  niche: string
  transformation: string
  themes: { t: string; d: string; level: string; hits?: number }[]
  verdict: string
  audience: string
  voice: string
  viable?: boolean
}

export interface MarketResearchCoverage {
  etsy: boolean
  google: boolean
  trends: boolean
  unavailable: string[]
}

export interface Pocket {
  id: string
  h: string
  ind: string
  niche: string
  know: string
  prob: string
  scores: {
    pain: number
    worse: number
    power: number
    speed: number
    painWhy?: string | null
    worseWhy?: string | null
    powerWhy?: string | null
    speedWhy?: string | null
  }
  src: string[]
  rec?: boolean
  grounded?: boolean
}

export interface ManuscriptSection {
  id: string
  title: string
  moment: string
  words: number
  text: string
  status: SectionStatus
  cites?: string[]
}

export interface ProductBrand {
  title: string
  palette: number
  paletteDetail?: Palette | null
  cover: number
  coverImageUrls?: (string | null)[]
  pageGraphicUrls?: Record<string, string>
}

export interface ProductFile {
  id: string
  fileType: string
  version: number
  downloadPath?: string
}

export interface ProductStep {
  status: StepStatus
  note: string
  progress: string[] | null
  gatePassed?: boolean
  qualityWarning?: string | null
}

export interface ThreadMessage {
  who: "relay" | "you"
  text: string
  t: string
}

export interface Listing {
  title: string
  price: number
  tags: string
  desc: string
  url?: string | null
  storeUrl?: string | null
  deliveryUrl?: string | null
}

export interface ListingDraftResponse {
  title: string
  headline: string
  description?: string | null
  price: number
}

export interface WhopDraftResponse {
  title: string
  headline: string
  description: string
  price: number | null
  currency: string
  affiliatePercent: number
  hasSavedDraft: boolean
  isLive: boolean
  checkoutUrl: string | null
  deliveryUrl: string | null
  externalProductId: string | null
  affiliateVerified: boolean | null
  incompleteSetup: boolean
  lastPublishError: string | null
  sections: string[]
  sampleTitle: string | null
  sampleExcerpt: string | null
  sampleNote: string | null
  coverImageUrl: string | null
  hasCoverImage: boolean
  whopDescriptionPreview: string
  whopDescriptionLimit: number
  whopDescriptionMaxIntroLength: number
  buyerOAuthConfigured: boolean
}

export interface WhopAccessLinkSyncResponse {
  deliveryUrl: string
  synced: boolean
}

export interface PublishState {
  platforms: string[]
  listings: Record<string, Listing>
  live: Record<string, string>
  step: number | null
  status: string
  current: string | null
}

export interface ChannelNumber {
  label: string
  value: string
}

export interface ChannelState {
  on?: boolean
  setting?: boolean
  week?: number
  clicks?: number
  /** Live status from channel settings (e.g. title A/B progress). */
  note?: string | null
  /** Marketplace SEO tracked URL (`/api/go/{channelId}`) — open to increment clicks. */
  clickUrl?: string | null
  /** Marketplace search title A. */
  titleA?: string | null
  /** Marketplace search title B. */
  titleB?: string | null
  /** A, B, or done. */
  titlePhase?: string | null
  /** When title A ends and the Whop title switches to B. */
  titleSwitchAt?: string | null
  /** When the title test ends. */
  titleEndsAt?: string | null
  /** A or B once the title test is over. */
  titleWinner?: string | null
  /** What title A got while it was live; absent until its half is over. */
  titleANums?: ChannelNumber[] | null
  /** What title B got while it was live; absent until its half is over. */
  titleBNums?: ChannelNumber[] | null
  /** When the next weekly approval opens; absent when it is open now. */
  nextApproveAt?: string | null
  /** The card's numbers while the channel is on. */
  nums?: ChannelNumber[] | null
  extras?: {
    pitch?: string
    suggestedTags?: string[]
  } | null
}

/** A creator found for the affiliate programme. */
export interface AffiliateCreator {
  id: number
  name: string
  handle: string
  url: string | null
  email: string
  link: string | null
  /** False when the creator has a link but no Whop account, so the seller pays the commission. */
  whopPays: boolean
  /** Times the link was opened. */
  clicks: number
  sales: number
}

export interface AffiliateCreatorPage {
  items: AffiliateCreator[]
  /** Creators that match the search. */
  total: number
  /** Where the next page starts; null on the last page. */
  next: number | null
  /** True while RelayGuy is still looking for creators. */
  searching: boolean
  /** True when the list has all the creators Find more may add. */
  full: boolean
}

/** What approving one channel this week would start. */
export interface ChannelWeekPlan {
  channel: string
  /** When the channel can be approved again; absent when it can be approved now. */
  nextApproveAt?: string | null
  /** False when an approval would start nothing new. */
  newWork: boolean
  /** The short count, for example "14 pins". */
  amount: string
  detail: string
  pins: number
  emails: number
  /** The most this approval can spend at the ad provider. */
  spendUsd: number
}

/** A pin posted to Pinterest for this product, newest first. */
export interface PostedPin {
  id: string
  title: string
  url: string
  postedAt: string | null
}

export type PromoPlatform = "youtube" | "tiktok"

export type PromoPostStatus =
  | "scheduled"
  | "posted"
  | "processing"
  | "failed"
  | "reconnect"
  | "cancelled"

export interface PromoPost {
  platform: PromoPlatform
  status: PromoPostStatus
  url: string | null
  error: string | null
  privacy?: string | null
}

export interface PromoReach {
  youtube: boolean
  tiktok: boolean
}

export interface PromoVideo {
  id?: string | null
  title: string
  dur: string
  status: string
  url?: string | null
  caption?: string | null
  scheduledFor?: string | null
  platforms?: string[] | null
  posts?: PromoPost[] | null
}

export interface PromoPin {
  id: string
  title: string
  url: string
  caption?: string | null
  status: string
}

export interface PromotePins {
  total: number
  ready: number
  running: number
  status: string
  samples: PromoPin[]
}

export interface PromoteState {
  videos: PromoVideo[]
  status: string
  scheduled: boolean
  /** Total estimate for ten Shorts (USD), when relevant. */
  estimateUsd?: number | null
  /** Cost of the next promote action (USD). */
  nextSpendUsd?: number | null
  /** Grounded media summary used for generation (e.g. "cover + 3 pages"). */
  groundingSummary?: string | null
  /** Most recent actionable generation error, if any. */
  lastError?: string | null
  /** Generated Pinterest pin graphics readiness & sample previews. */
  pins?: PromotePins | null
  /** Promo engine that will render the Shorts. Missing on old payloads → treat as "higgsfield". */
  engine?: string | null
  /** Whether the engine requires a Higgsfield key. Missing → false (free flip-through). */
  requiresHiggsfield?: boolean | null
  /** Target batch size for Shorts (default 10). */
  total?: number | null
  /** Connected Shorts publishing accounts (YouTube / TikTok). */
  reach?: PromoReach | null
}

export interface Order {
  t: string
  amt: number
  via: string
  /** Whop amount_after_fees. Missing until Whop reports the payout. */
  net?: number | null
}

export interface Product {
  id: string
  name: string
  input: string
  mode: BuildMode
  forElse: boolean
  client: string
  authorName?: string
  partnerId: string | null
  sources: SourceItem[]
  profile: SourceProfile | null
  instagramCoverage?: InstagramCoverage | null
  orders: Order[]
  pockets: Pocket[]
  pocket: Pocket | null
  marketCoverage?: MarketResearchCoverage | null
  type: string | null
  typePriceSuggestions?: Record<string, TypePriceSuggestion>
  structure: ManuscriptSection[]
  words: number
  pageCount?: number | null
  pageCountA4?: number | null
  brand: ProductBrand | null
  files?: ProductFile[]
  stage: ProductStage
  cur: number
  steps: ProductStep[]
  thread: ThreadMessage[]
  publish: PublishState
  distribute: Record<string, ChannelState>
  promote: PromoteState
  metrics: {
    sales: number
    /** Customer paid (Whop usd_total). */
    revenue: number
    /** Creator payout after Whop fees. Null when any sale is missing that amount. */
    netRevenue?: number | null
    leads: number
    visits: number
  }
  spend: number
  remainingEstimate?: number | null
  pricingAvailable?: boolean
  pricingMessage?: string | null
  qualityWarning?: string | null
  lastError?: { code: string; message: string } | null
  cancelled?: boolean
  created: string
  updated: string
}

export interface ConnectionState {
  status: "connected"
  label: string
  t: string
}

export interface Partner {
  id: string
  name: string
  handle: string
  plat: PartnerPlatform
  url?: string
  followers: string
  niche: string
  signal: string
  list?: string
  product?: string
  email: string
  status: PartnerStatus
  step: number
  reply: string
  productId: string | null
  split?: number
  from: "scout" | "own"
  sentAt?: string
  /** When the next follow-up email goes out; missing when none is planned. */
  nextFollowUpAt?: string | null
}

export interface OutreachTemplate {
  subject: string
  body: string
  f1: string
  f2: string
  split: number
  cap: number
  postalAddress?: string
}

export interface Workspace {
  sub: SubscriptionPlan | null
  role: UserRole
  seen: { onboard: boolean }
  services: Record<string, ConnectionState>
}

export interface AdminStats {
  subscribers: number
  productsBuilt: number
  listedRate: string
  firstSaleRate: string
  fromSourcesRate: string
  outreachSent: number
  replyRate: string
  partnerLive: number
}

export interface CreateProductInput {
  name: string
  input: string
  mode: BuildMode
  forElse?: boolean
  client?: string
  partnerId?: string | null
  sources?: SourceItem[]
  pendingFilesCount?: number
  copySourcesFromProductId?: string
  copySourceIds?: string[]
}

export interface ScoutResult extends Omit<
  Partner,
  "id" | "status" | "step" | "reply" | "productId" | "from" | "sentAt" | "split"
> {
  product: string
  list: string
}
