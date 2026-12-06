import { Link } from "react-router"

import { LegalDocShell, LegalSection } from "@/features/legal/components/legal-doc-shell"
import { ROUTES } from "@/constants/routes"
import { linkClass } from "@/lib/proto"

const LAST_UPDATED = "4 December 2026"

export function RefundPage() {
  return (
    <LegalDocShell
      title="Refund policy"
      lastUpdated={LAST_UPDATED}
      intro={
        <p>
          This policy covers RelayGuy subscription payments processed by{" "}
          <strong className="font-semibold text-foreground">Paddle</strong> (Merchant of Record).
          It does not cover AI provider fees, Whop sales, or other third-party charges you pay
          outside RelayGuy.
        </p>
      }
    >
      <LegalSection title="7-day refund window">
        <p>
          You may request a refund within <strong className="font-semibold text-foreground">7 days</strong>{" "}
          of your most recent RelayGuy subscription payment, if you have not made substantial use of
          the service during that period.
        </p>
        <p>
          “Substantial use” includes things like completing multiple product-build steps, publishing
          a listing, sending Partners outreach, or otherwise using paid features beyond a brief
          look around.
        </p>
      </LegalSection>

      <LegalSection title="How to request a refund">
        <p>
          Email{" "}
          <a className={linkClass} href="mailto:support@relayguy.com">
            support@relayguy.com
          </a>{" "}
          from the address on your RelayGuy account. Include your account email, the plan you bought
          (6 months or yearly), and the approximate purchase date.
        </p>
        <p>
          Approved refunds are processed through Paddle. Timing depends on Paddle and your payment
          method (often a few business days after approval).
        </p>
      </LegalSection>

      <LegalSection title="What we generally do not refund">
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Requests made more than 7 days after payment</li>
          <li>Renewals you forgot to cancel after the 7-day window for that charge</li>
          <li>
            AI costs billed by Google, OpenAI, or other providers on keys you connected — those are
            not RelayGuy subscription fees
          </li>
          <li>Fees charged by Whop, marketplaces, or other connected platforms</li>
          <li>Chargebacks filed without contacting support first when a refund was still available</li>
        </ul>
      </LegalSection>

      <LegalSection title="Cancellations">
        <p>
          Canceling stops future renewals. It does not automatically refund the current prepaid
          period unless you also qualify under the 7-day rule above. You keep access until the end of
          the paid period shown in your account.
        </p>
      </LegalSection>

      <LegalSection title="Consumer rights">
        <p>
          If local law gives you mandatory cooling-off or refund rights beyond this policy, those
          rights still apply. Nothing here limits rights you cannot waive by contract.
        </p>
      </LegalSection>

      <LegalSection title="Contact">
        <p>
          San San Win · Bangkok, Thailand · RelayGuy support:{" "}
          <a className={linkClass} href="mailto:support@relayguy.com">
            support@relayguy.com
          </a>
          .
        </p>
        <p>
          Related:{" "}
          <Link to={ROUTES.terms} className={linkClass}>
            Terms &amp; policies
          </Link>
          {" · "}
          <Link to={ROUTES.privacy} className={linkClass}>
            Privacy policy
          </Link>
          {" · "}
          <Link to={ROUTES.pricing} className={linkClass}>
            Pricing
          </Link>
          .
        </p>
      </LegalSection>
    </LegalDocShell>
  )
}
