import { ArrowUpRight } from "lucide-react"

import { ProductCover } from "@/features/public/components/product-cover"
import { protoBtn } from "@/lib/proto"
import { cn } from "@/lib/utils"
import type { PublicProductPage } from "@/shared/services/public.service"

interface ProductHeroProps {
  product: PublicProductPage
}

export function ProductHero({ product }: ProductHeroProps) {
  return (
    <section className="mx-auto grid max-w-[1120px] items-center gap-8 px-4 py-8 sm:px-5 sm:py-16 md:grid-cols-[minmax(0,280px)_minmax(0,1fr)] md:gap-12 lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)] lg:gap-20">
      <ProductCover item={product} className="mx-auto max-w-52 md:max-w-none" />
      <div className="min-w-0">
        <h1 className="text-3xl tracking-[-0.03em] text-balance break-words sm:text-4xl lg:text-5xl lg:leading-[1.08]">
          {product.title}
        </h1>
        <p className="mt-4 text-base font-medium text-muted-foreground">
          by {product.author}
        </p>
        {product.preview ? (
          <p className="mt-6 max-w-[56ch] text-base text-pretty text-muted-foreground lg:text-lg">
            {product.preview}
          </p>
        ) : null}
        {product.checkoutUrl ? (
          <a
            href={product.checkoutUrl}
            className={cn(protoBtn({ size: "big" }), "mt-8")}
          >
            Get it on Whop
            <ArrowUpRight aria-hidden className="size-4" />
          </a>
        ) : null}
      </div>
    </section>
  )
}
