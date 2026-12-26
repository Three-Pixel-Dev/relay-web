import type { ReactNode } from "react"
import { useMutation, useQuery } from "@tanstack/react-query"
import { Link, useParams, useSearchParams } from "react-router"

import { BrandLogo } from "@/components/common/relayguy-mark"
import { Spin } from "@/components/common/spin"
import { ThemeToggle } from "@/components/common/theme-toggle"
import { ROUTES } from "@/constants/routes"
import { EmailForm } from "@/features/public/components/email-form"
import { cardClass, protoBtn } from "@/lib/proto"
import { cn } from "@/lib/utils"
import {
  confirmEmail,
  getPublicProduct,
  signupForSample,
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

function Message({ text }: { text: string }) {
  return (
    <Shell>
      <p className={cn(cardClass, "rounded-2xl p-5 text-[14px]")}>{text}</p>
    </Shell>
  )
}

export function ProductLandingPage() {
  const { productId = "" } = useParams()
  const [params] = useSearchParams()
  const src = params.get("src") ?? undefined
  const { data, isLoading, isError } = useQuery({
    queryKey: ["public-product", productId, src],
    queryFn: () => getPublicProduct(productId, src),
    retry: false,
    staleTime: Infinity,
  })

  if (isLoading) return <Message text="Loading…" />
  if (isError || !data) return <Message text="This page is not available." />

  return (
    <Shell>
      <h1 className="text-[30px]">{data.title}</h1>
      <p className="mt-1 text-[13px] text-muted-foreground">by {data.author}</p>
      {data.preview ? <p className="mt-4 text-[14px] leading-relaxed">{data.preview}</p> : null}
      {data.contents.length ? (
        <ul className="mt-4 list-disc pl-5 text-[13.5px] leading-relaxed text-muted-foreground">
          {data.contents.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>
      ) : null}
      {data.checkoutUrl ? (
        <a href={data.checkoutUrl} className={cn(protoBtn(), "mt-5")}>
          Get it
        </a>
      ) : null}
      {data.sample ? (
        <section className={cn(cardClass, "mt-6 rounded-2xl p-5")}>
          <h2 className="mb-3 text-[18px]">Get a free one-page sample</h2>
          <EmailForm
            button="Send me the sample"
            agree="Email me the sample and a few messages about this product and the author's next one. I can unsubscribe at any time."
            submit={(email) => signupForSample(productId, email, src)}
          />
        </section>
      ) : null}
    </Shell>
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
