import type { RouteObject } from "react-router"

import {
  AdminPage,
  AdminSubscriberDetailPage,
  BuildPage,
  ConnectionsPage,
  DistributePage,
  PartnersPage,
  ProductOverviewPage,
  ProductsPage,
  ProfilePage,
  PromotePage,
  PublishPage,
  StartPage,
} from "@/constants/lazyload"

export const appRoutes: RouteObject[] = [
  { path: "start", element: <StartPage /> },
  { path: "profile", element: <ProfilePage /> },
  { path: "products", element: <ProductsPage /> },
  { path: "products/:id", element: <ProductOverviewPage /> },
  { path: "products/:id/build", element: <BuildPage /> },
  { path: "products/:id/publish", element: <PublishPage /> },
  { path: "products/:id/distribute", element: <DistributePage /> },
  { path: "products/:id/promote", element: <PromotePage /> },
  { path: "partners", element: <PartnersPage /> },
  { path: "connections", element: <ConnectionsPage /> },
  {
    path: "admin",
    element: <AdminPage />,
  },
  {
    path: "admin/subscribers/:userId",
    element: <AdminSubscriberDetailPage />,
  },
]
