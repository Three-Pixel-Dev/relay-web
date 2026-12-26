import { useReducedMotion } from "framer-motion"
import { useRef } from "react"

import { Reveal } from "@/components/common/reveal"
import { SiteFooter } from "@/components/common/site-footer"
import { EmailForm } from "@/features/public/components/email-form"
import { PublicHeader } from "@/features/public/components/public-header"
import { PublicNotice } from "@/features/public/components/public-notice"
import { StorefrontShelf } from "@/features/public/components/storefront-shelf"
import { StorefrontSkeleton } from "@/features/public/components/storefront-skeleton"
import { TaglineReveal } from "@/features/public/components/tagline-reveal"
import { protoBtn } from "@/lib/proto"
import { cn } from "@/lib/utils"
import { useStorefrontQuery } from "@/shared/queries/public.query"
import { subscribeWeekly } from "@/shared/services/public.service"
import { weekRangeLabel } from "@/util/week-range"

export function StorefrontPage() {
  const scrollRef = useRef<HTMLDivElement>(null)
  const emailRef = useRef<HTMLElement>(null)
  const reduceMotion = useReducedMotion()
  const { data, isPending, isFetching, refetch } = useStorefrontQuery()
  const week = data ? weekRangeLabel(data.week) : null

  function goToEmail() {
    emailRef.current?.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start",
    })
    emailRef.current?.querySelector("input")?.focus({ preventScroll: true })
  }

  function renderShelf() {
    if (isPending) return <StorefrontSkeleton />
    if (!data) {
      return (
        <PublicNotice
          title="The products did not load"
          text="Something went wrong while loading this week. Try again in a moment."
        >
          <button
            type="button"
            className={protoBtn()}
            disabled={isFetching}
            onClick={() => refetch()}
          >
            {isFetching ? "Trying again" : "Try again"}
          </button>
        </PublicNotice>
      )
    }
    if (!data.items.length) {
      return (
        <PublicNotice
          title="Nothing is featured yet this week"
          text="The shelf starts empty every Monday. Leave your email and new products come to you."
        >
          <button type="button" className={protoBtn()} onClick={goToEmail}>
            Get the weekly email
          </button>
        </PublicNotice>
      )
    }
    return <StorefrontShelf items={data.items} root={scrollRef} />
  }

  return (
    <div
      ref={scrollRef}
      className="h-full overflow-x-clip overflow-y-auto bg-background text-foreground"
    >
      <PublicHeader>
        <button
          type="button"
          className={cn(protoBtn({ variant: "ghost" }), "px-3 py-2 sm:px-4")}
          onClick={goToEmail}
        >
          Weekly email
        </button>
      </PublicHeader>

      <main>
        <section className="mx-auto max-w-[1120px] px-4 pt-12 pb-16 sm:px-5 sm:pt-16 sm:pb-24">
          <div className="mb-8 grid items-end gap-4 sm:mb-12 lg:grid-cols-[1fr_auto] lg:gap-12">
            <h1 className="text-4xl tracking-[-0.035em] sm:text-6xl">
              New this week
            </h1>
            <div className="max-w-[40ch] text-base text-muted-foreground">
              {week ? (
                <p className="font-semibold text-foreground">{week}</p>
              ) : null}
              <p className="text-pretty">
                Digital products made by independent creators with RelayGuy.
              </p>
            </div>
          </div>
          {renderShelf()}
        </section>

        {data?.items.length ? (
          <section className="border-y border-border bg-muted">
            <div className="mx-auto max-w-[1120px] px-4 py-16 sm:px-5 sm:py-24">
              <TaglineReveal
                root={scrollRef}
                lines={[
                  "Each one started with something a person knew.",
                  "The shelf starts fresh every Monday.",
                ]}
              />
            </div>
          </section>
        ) : null}

        <section ref={emailRef} className="scroll-mt-16">
          <Reveal
            root={scrollRef}
            className="mx-auto grid max-w-[1120px] items-start gap-8 px-4 py-16 sm:px-5 sm:py-24 md:grid-cols-2 md:gap-16"
          >
            <div>
              <h2 className="text-3xl text-balance sm:text-4xl">
                Get the weekly email
              </h2>
              <p className="mt-4 max-w-[44ch] text-base text-pretty text-muted-foreground">
                The week’s new products in one message. At most one a week, and
                none when there is nothing new.
              </p>
            </div>
            <EmailForm
              button="Subscribe"
              agree="Email me RelayGuy's weekly new products. I can unsubscribe at any time."
              submit={subscribeWeekly}
            />
          </Reveal>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}
