import { useRef, type ReactNode } from "react"
import { Link, useParams, useSearchParams } from "react-router"

import { Reveal } from "@/components/common/reveal"
import { SiteFooter } from "@/components/common/site-footer"
import { ROUTES } from "@/constants/routes"
import { EmailForm } from "@/features/public/components/email-form"
import { ProductContents } from "@/features/public/components/product-contents"
import { ProductHero } from "@/features/public/components/product-hero"
import { ProductSkeleton } from "@/features/public/components/product-skeleton"
import { PublicHeader } from "@/features/public/components/public-header"
import { PublicNotice } from "@/features/public/components/public-notice"
import { protoBtn } from "@/lib/proto"
import { cn } from "@/lib/utils"
import { usePublicProductQuery } from "@/shared/queries/public.query"
import { signupForSample } from "@/shared/services/public.service"

const SPLIT =
  "mx-auto grid max-w-[1120px] items-start gap-8 px-4 py-16 sm:px-5 sm:py-24 md:grid-cols-2 md:gap-16"

export function ProductPage() {
  const { productId = "" } = useParams()
  const [params] = useSearchParams()
  const src = params.get("src") ?? undefined
  const scrollRef = useRef<HTMLDivElement>(null)
  const { data, isPending } = usePublicProductQuery(productId, src)

  function renderProduct(): ReactNode {
    if (isPending) return <ProductSkeleton />
    if (!data) {
      return (
        <div className="mx-auto max-w-[1120px] px-4 py-12 sm:px-5 sm:py-16">
          <PublicNotice
            title="This page is not available"
            text="The product may have been taken down, or the link is not complete."
          >
            <Link to={ROUTES.discover} className={protoBtn()}>
              See new products
            </Link>
          </PublicNotice>
        </div>
      )
    }
    return (
      <>
        <ProductHero product={data} />

        {data.contents.length ? (
          <section className="border-t border-border">
            <div className={SPLIT}>
              <h2 className="text-3xl text-balance sm:text-4xl">
                What’s inside
              </h2>
              <ProductContents sections={data.contents} />
            </div>
          </section>
        ) : null}

        {data.sample ? (
          <section className="border-t border-border bg-muted">
            <Reveal root={scrollRef} className={SPLIT}>
              <div>
                <h2 className="text-3xl text-balance sm:text-4xl">
                  Read a page first
                </h2>
                <p className="mt-4 max-w-[44ch] text-base text-pretty text-muted-foreground">
                  Get a free one-page sample by email before you decide.
                </p>
              </div>
              <EmailForm
                button="Send me the sample"
                agree="Email me the sample and a few messages about this product and the author's next one. I can unsubscribe at any time."
                submit={(email) => signupForSample(productId, email, src)}
              />
            </Reveal>
          </section>
        ) : null}
      </>
    )
  }

  return (
    <div
      ref={scrollRef}
      className="flex h-full flex-col overflow-x-clip overflow-y-auto bg-background text-foreground"
    >
      <PublicHeader>
        <Link
          to={ROUTES.discover}
          className={cn(protoBtn({ variant: "ghost" }), "px-3 py-2 sm:px-4")}
        >
          New products
        </Link>
      </PublicHeader>
      <main className="flex-1 shrink-0">{renderProduct()}</main>
      <SiteFooter className="shrink-0" />
    </div>
  )
}
