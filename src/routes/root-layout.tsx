import { Outlet, ScrollRestoration } from "react-router"

import { AppModal } from "@/components/common/app-modal"
import { AppToast } from "@/components/common/app-toast"

export function RootLayout() {
  return (
    <>
      <Outlet />
      <ScrollRestoration />
      <AppModal />
      <AppToast />
    </>
  )
}
