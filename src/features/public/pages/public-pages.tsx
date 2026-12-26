import type { ReactNode } from "react"
import { useMutation } from "@tanstack/react-query"
import { Link, useParams } from "react-router"

import { BrandLogo } from "@/components/common/relayguy-mark"
import { Spin } from "@/components/common/spin"
import { ThemeToggle } from "@/components/common/theme-toggle"
import { ROUTES } from "@/constants/routes"
import { cardClass, protoBtn } from "@/lib/proto"
import { cn } from "@/lib/utils"
import {
  confirmEmail,
  unsubscribeEmail,
} from "@/shared/services/public.service"
import { apiError } from "@/util/api-error"

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-full flex-col overflow-y-auto bg-background text-foreground">
      <header className="mx-auto flex w-full max-w-[640px] items-center justify-between px-5 py-4">
        <Link to={ROUTES.landing} aria-label="RelayGuy">
          <BrandLogo size={36} />
        </Link>
        <ThemeToggle />
      </header>
      <main className="mx-auto w-full max-w-[640px] px-5 pb-12">{children}</main>
    </div>
  )
}

/** A button press, not the page load, acts: mail scanners open links on their own. */
export function ConfirmEmailPage() {
  const { token = "" } = useParams()
  const confirm = useMutation({ mutationFn: () => confirmEmail(token) })

  return (
    <Shell>
      <div className={cn(cardClass, "space-y-3 rounded-2xl p-5")}>
        {confirm.isSuccess ? (
          <>
            <p className="text-[14px]">Your email is confirmed.</p>
            {confirm.data.sampleUrl ? (
              <a href={confirm.data.sampleUrl} className={protoBtn()}>
                Open the free sample
              </a>
            ) : null}
          </>
        ) : (
          <>
            <p className="text-[14px]">Confirm that you want these emails.</p>
            {confirm.isError ? (
              <p role="alert" className="text-[12.5px] text-destructive">
                {apiError(confirm.error).message}
              </p>
            ) : null}
            <button type="button" className={protoBtn()} disabled={confirm.isPending} onClick={() => confirm.mutate()}>
              {confirm.isPending ? <Spin /> : null}
              Confirm my email
            </button>
          </>
        )}
      </div>
    </Shell>
  )
}

export function UnsubscribePage() {
  const { token = "" } = useParams()
  const stop = useMutation({ mutationFn: () => unsubscribeEmail(token) })

  return (
    <Shell>
      <div className={cn(cardClass, "space-y-3 rounded-2xl p-5")}>
        {stop.isSuccess ? (
          <p className="text-[14px]">You are unsubscribed. No more emails will be sent.</p>
        ) : (
          <>
            <p className="text-[14px]">Stop receiving these emails?</p>
            {stop.isError ? (
              <p role="alert" className="text-[12.5px] text-destructive">
                {apiError(stop.error).message}
              </p>
            ) : null}
            <button type="button" className={protoBtn()} disabled={stop.isPending} onClick={() => stop.mutate()}>
              {stop.isPending ? <Spin /> : null}
              Unsubscribe
            </button>
          </>
        )}
      </div>
    </Shell>
  )
}
