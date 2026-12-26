import { createBrowserRouter } from "react-router"

import { AppLayout } from "@/components/layouts/app-layout"
import { AuthLayout } from "@/components/layouts/auth-layout"
import { ForgotPasswordPage } from "@/features/auth/pages/forgot-password-page"
import { LoginPage } from "@/features/auth/pages/login-page"
import { ResetPasswordPage } from "@/features/auth/pages/reset-password-page"
import { SignupPage } from "@/features/auth/pages/signup-page"
import { RequireAuth } from "@/features/auth/components/require-auth"
import { LandingPage } from "@/constants/lazyload"
import { PricingPage } from "@/features/legal/pages/pricing-page"
import { PrivacyPage } from "@/features/legal/pages/privacy-page"
import { RefundPage } from "@/features/legal/pages/refund-page"
import { TermsPage } from "@/features/legal/pages/terms-page"
import {
  ConfirmEmailPage,
  UnsubscribePage,
} from "@/features/public/pages/public-pages"
import { ProductPage } from "@/features/public/pages/product-page"
import { StorefrontPage } from "@/features/public/pages/storefront-page"
import { appRoutes } from "@/routes/app-routes"

import { NotFoundPage } from "./not-found-page"
import { RootLayout } from "./root-layout"
import { RouteErrorBoundary } from "./route-error-boundary"

export const router = createBrowserRouter([
  {
    path: "/",
    element: <RootLayout />,
    errorElement: <RouteErrorBoundary />,
    children: [
      { index: true, element: <LandingPage /> },
      {
        element: <AuthLayout />,
        children: [
          { path: "login", element: <LoginPage /> },
          { path: "signup", element: <SignupPage /> },
          { path: "forgot-password", element: <ForgotPasswordPage /> },
          { path: "reset-password", element: <ResetPasswordPage /> },
        ],
      },
      { path: "privacy", element: <PrivacyPage /> },
      { path: "terms", element: <TermsPage /> },
      { path: "pricing", element: <PricingPage /> },
      { path: "refund", element: <RefundPage /> },
      { path: "p/:productId", element: <ProductPage /> },
      { path: "discover", element: <StorefrontPage /> },
      { path: "email/confirm/:token", element: <ConfirmEmailPage /> },
      { path: "email/unsubscribe/:token", element: <UnsubscribePage /> },
      {
        element: <RequireAuth />,
        children: [
          {
            element: <AppLayout />,
            children: [...appRoutes, { path: "*", element: <NotFoundPage /> }],
          },
        ],
      },
    ],
  },
])
