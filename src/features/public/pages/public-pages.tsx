import { useState, type FormEvent, type ReactNode } from "react"
import { useMutation, useQuery } from "@tanstack/react-query"
import { Link, useParams, useSearchParams } from "react-router"

import { BrandLogo } from "@/components/common/relayguy-mark"
import { Spin } from "@/components/common/spin"
import { ThemeToggle } from "@/components/common/theme-toggle"
import { ROUTES } from "@/constants/routes"
import { cardClass, protoBtn } from "@/lib/proto"
import { cn } from "@/lib/utils"
import {
  confirmEmail,
  getPublicProduct,
  getStorefront,
  signupForSample,
  subscribeWeekly,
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

function EmailForm({
  button,
  agree,
  submit,
}: {
  button: string
  agree: string
  submit: (email: string) => Promise<void>
}) {
  const [email, setEmail] = useState("")
  const [consent, setConsent] = useState(false)
  const send = useMutation({ mutationFn: submit })

  if (send.isSuccess) {
    return <p className="text-[14px]">Check your email and confirm your address.</p>
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    send.mutate(email)
  }

  return (
    <form onSubmit={onSubmit} className="space-y-2.5">
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="you@example.com"
        aria-label="Email address"
        className="w-full rounded-lg border border-border bg-muted px-3 py-2.5 text-[14px]"
      />
      <label className="flex gap-2 text-[12.5px] text-muted-foreground">
        <input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        {agree}
      </label>
      {send.isError ? (
        <p role="alert" className="text-[12.5px] text-destructive">
          {apiError(send.error).message}
        </p>
      ) : null}
      <button type="submit" className={protoBtn()} disabled={send.isPending}>
        {send.isPending ? <Spin /> : null}
        {button}
      </button>
    </form>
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

export function StorefrontPage() {
  const { data, isLoading } = useQuery({ queryKey: ["storefront"], queryFn: getStorefront })

  return (
    <Shell>
      <h1 className="text-[30px]">New products</h1>
      <p className="mt-1 text-[13px] text-muted-foreground">Featured on RelayGuy this week</p>
      <div className="mt-4 space-y-2.5">
        {isLoading ? <p className="text-[14px]">Loading…</p> : null}
        {data && !data.items.length ? (
          <p className="text-[14px] text-muted-foreground">Nothing is featured yet this week.</p>
        ) : null}
        {data?.items.map((item) => (
          <a
            key={item.productId}
            href={item.link}
            className={cn(cardClass, "block rounded-2xl p-4 hover:border-foreground")}
          >
            <b className="block text-[15px]">{item.title}</b>
            <span className="text-[12.5px] text-muted-foreground">by {item.author}</span>
          </a>
        ))}
      </div>
      <section className={cn(cardClass, "mt-6 rounded-2xl p-5")}>
        <h2 className="mb-3 text-[18px]">Get the weekly email</h2>
        <EmailForm
          button="Subscribe"
          agree="Email me RelayGuy's weekly new products. I can unsubscribe at any time."
          submit={subscribeWeekly}
        />
      </section>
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
