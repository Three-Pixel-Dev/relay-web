import { pageLoader } from "@/components/core/page-loader"

export const LandingPage = pageLoader(
  () => import("@/features/landing/pages/landing-page"),
  "LandingPage"
)

export const StartPage = pageLoader(
  () => import("@/features/start/pages/start-page"),
  "StartPage"
)

export const ProductsPage = pageLoader(
  () => import("@/features/products/pages/products-page"),
  "ProductsPage"
)

export const ConnectionsPage = pageLoader(
  () => import("@/features/connections/pages/connections-page"),
  "ConnectionsPage"
)

export const ProfilePage = pageLoader(
  () => import("@/features/auth/pages/profile-page"),
  "ProfilePage"
)

export const ProductOverviewPage = pageLoader(
  () => import("@/features/products/pages/product-overview-page"),
  "ProductOverviewPage"
)

export const PublishPage = pageLoader(
  () => import("@/features/products/pages/publish-page"),
  "PublishPage"
)

export const DistributePage = pageLoader(
  () => import("@/features/products/pages/distribute-page"),
  "DistributePage"
)

export const PromotePage = pageLoader(
  () => import("@/features/products/pages/promote-page"),
  "PromotePage"
)

export const BuildPage = pageLoader(
  () => import("@/features/products/pages/build-page"),
  "BuildPage"
)

export const PartnersPage = pageLoader(
  () => import("@/features/partners/pages/partners-page"),
  "PartnersPage"
)

export const AdminPage = pageLoader(
  () => import("@/features/admin/pages/admin-page"),
  "AdminPage"
)

export const AdminSubscriberDetailPage = pageLoader(
  () => import("@/features/admin/pages/admin-subscriber-detail-page"),
  "AdminSubscriberDetailPage"
)
