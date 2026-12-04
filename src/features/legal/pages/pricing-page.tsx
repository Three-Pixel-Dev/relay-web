import { Link } from "react-router"

import { LegalDocShell, LegalSection } from "@/features/legal/components/legal-doc-shell"
import { ROUTES } from "@/constants/routes"
import { linkClass, protoBtn } from "@/lib/proto"
import { cn } from "@/lib/utils"

const LAST_UPDATED = "4 December 2026"

export function PricingPage() {
  return (
    <LegalDocShell
      title="Pricing"
      lastUpdated={LAST_UPDATED}
      intro={
        <p>
          One price for RelayGuy. Unlimited products. No trial. AI usage runs on your own keys at
          the providers’ prices. Checkout is handled by{" "}
          <strong className="font-semibold text-foreground">Paddle</strong> as Merchant of Record.
        </p>
      }
    >
      <div className="mb-10 grid max-w-[720px] grid-cols-1 gap-4 sm:grid-cols-2">
        <PlanCard
          name="6 months"
          price="$99"
          detail="One payment covers six months of RelayGuy."
          cta="Choose 6 months"
        />
        <PlanCard
          name="Yearly"
          price="$149"
          detail="Best value — same access for a full year."
          cta="Choose yearly"
          featured
        />
      </div>

      <LegalSection title="What’s included">
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Unlimited product builds while your plan is active</li>
          <li>Publish, distribute, promote, and Partners outreach tools in the app</li>
          <li>You bring your own AI keys and connected accounts (Whop, Gmail, and others)</li>
        </ul>
      </LegalSection>

      <LegalSection title="What’s not included">
        <p>
          AI provider fees, marketplace fees (for example Whop), and any third-party tools you
          connect are billed by those companies — not by RelayGuy.
        </p>
      </LegalSection>

      <LegalSection title="Billing">
        <p>
          Plans are prepaid through Paddle. Taxes may be calculated by Paddle at checkout. For
          refunds, see our{" "}
          <Link to={ROUTES.refund} className={linkClass}>
            Refund policy
          </Link>
          .
        </p>
      </LegalSection>

      <p className="mt-8 max-w-[70ch] border-t border-border pt-5 text-[13px] text-muted-foreground">
        Questions?{" "}
        <a className={linkClass} href="mailto:support@relayguy.com">
          support@relayguy.com
        </a>
      </p>
    </LegalDocShell>
  )
}

function PlanCard({
  name,
  price,
  detail,
  cta,
  featured,
}: {
  name: string
  price: string
  detail: string
  cta: string
  featured?: boolean
}) {
  return (
    <div
      className={cn(
        "relative flex flex-col gap-2 rounded-2xl border bg-card p-5",
        featured ? "border-[1.5px] border-foreground" : "border-border"
      )}
    >
      {featured ? (
        <span className="absolute top-3.5 right-3.5 inline-flex rounded-full bg-success/15 px-2.5 py-1 text-xs font-semibold text-success">
          Best value
        </span>
      ) : null}
      <h2 className="text-[15px] font-bold text-foreground">{name}</h2>
      <div className="text-[36px] leading-none font-extrabold tracking-[-0.03em] text-foreground">
        {price}
      </div>
      <p className="text-[13px] text-muted-foreground">{detail}</p>
      <Link
        to={ROUTES.login}
        className={cn(protoBtn({ variant: featured ? "sun" : "ghost" }), "mt-2 w-full")}
      >
        {cta}
      </Link>
    </div>
  )
}
