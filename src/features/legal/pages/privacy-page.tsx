import { Link } from "react-router"

import { LegalDocShell, LegalSection } from "@/features/legal/components/legal-doc-shell"
import { ROUTES } from "@/constants/routes"
import { linkClass } from "@/lib/proto"

const LAST_UPDATED = "4 December 2026"

export function PrivacyPage() {
  return (
    <LegalDocShell
      title="Privacy Policy"
      lastUpdated={LAST_UPDATED}
      intro={
        <p>
          This policy explains what RelayGuy collects and why. RelayGuy is operated by{" "}
          <span className="text-foreground">San San Win, living in Bangkok, Thailand</span>. It is
          written for how RelayGuy works today — sign-in, subscriptions, product build, Connections,
          outreach, and promotion — not for features that are still coming soon.
        </p>
      }
    >
      <LegalSection title="Who we are">
        <p>
          RelayGuy helps you build digital products, publish them (for example on Whop), distribute
          and promote them, and run partnership outreach. The service is operated by San San Win,
          living in Bangkok, Thailand (“we”, “us”).
        </p>
        <p>
          Privacy questions:{" "}
          <a className={linkClass} href="mailto:support@relayguy.com">
            support@relayguy.com
          </a>
          .
        </p>
      </LegalSection>

      <LegalSection title="Account and sign-in">
        <p>
          You can create or open an account with{" "}
          <strong className="font-semibold text-foreground">Google Sign-In</strong> or email and
          password. Google may share basic identity with us (typically name, email, and a Google
          account identifier). We use that to create or match your RelayGuy account and keep you
          signed in.
        </p>
        <p>
          In Profile you may set a display name and an optional password. Passwords are stored only
          in hashed form on our servers; we do not see your Google password.
        </p>
      </LegalSection>

      <LegalSection title="Subscriptions and payments">
        <p>
          Paid plans are billed through{" "}
          <strong className="font-semibold text-foreground">Paddle</strong> as Merchant of Record.
          Card and payment details are entered in Paddle’s checkout and handled by Paddle. RelayGuy
          stores subscription and customer references so we can show plan status and manage renewals
          — not your full card number.
        </p>
        <p>
          Paddle processes payments under its own privacy policy as Merchant of Record. See also our{" "}
          <Link to={ROUTES.refund} className={linkClass}>
            Refund policy
          </Link>{" "}
          and{" "}
          <Link to={ROUTES.pricing} className={linkClass}>
            Pricing
          </Link>
          .
        </p>
      </LegalSection>

      <LegalSection title="Product build content">
        <p>
          When you build a product, RelayGuy stores the content you provide and what the product
          pipeline produces: sources, summaries, structure, manuscript and design assets, listings,
          and related product metadata. That material lives in your workspace so you can edit,
          publish, and measure it.
        </p>
      </LegalSection>

      <LegalSection title="Connections">
        <p>
          In Connections you may link third-party accounts or paste API keys so RelayGuy can act on
          your behalf (for example Gmail, Whop, social platforms, beehiiv, Higgsfield, and AI
          provider keys). Credentials and tokens are stored so the integration keeps working. We use
          them only to provide the features you turn on. Each connected service also processes data
          under its own privacy policy.
        </p>
      </LegalSection>

      <LegalSection title="Distribute, promote, and outreach">
        <p>
          When you publish, distribute, or promote, RelayGuy may send content and schedule posts to
          the channels you connected. For Partners outreach, emails go out from your own mailbox,
          with caps and follow-ups you configure. Prospect lists, templates, and send/reply status
          are stored so you can run and track campaigns.
        </p>
      </LegalSection>

      <LegalSection title="Analytics and metrics">
        <p>
          RelayGuy shows product and workspace metrics such as sales, revenue, leads, visits, and
          outreach activity. Some figures come from connected platforms; others are derived from
          activity inside RelayGuy. We use this to power your dashboards and improve reliability.
        </p>
      </LegalSection>

      <LegalSection title="Third-party processors">
        <p>Depending on what you use, data may be processed by:</p>
        <ul className="mt-2 list-disc space-y-1.5 pl-5">
          <li>Google (Sign-In, Gmail, YouTube, Gemini API when you supply a key)</li>
          <li>Paddle (RelayGuy subscription payments, Merchant of Record)</li>
          <li>Whop, Pinterest, TikTok, Instagram / Meta, beehiiv, Higgsfield</li>
          <li>Our hosting and infrastructure providers that run RelayGuy’s app and API</li>
        </ul>
        <p className="mt-3">
          Those providers receive only what is needed for the feature you requested. Their terms and
          privacy policies apply to their processing.
        </p>
      </LegalSection>

      <LegalSection title="Cookies and local storage">
        <p>
          RelayGuy uses browser storage (for example session tokens) to keep you signed in and
          remember UI state. We do not use that storage to sell advertising profiles.
        </p>
      </LegalSection>

      <LegalSection title="Retention and your choices">
        <p>
          We keep account, product, connection, and metrics data while your account is active and as
          needed to operate the service or meet legal obligations. You can update profile details in
          the app, disconnect services in Connections, and stop using RelayGuy at any time. For
          deletion or export requests, email{" "}
          <a className={linkClass} href="mailto:support@relayguy.com">
            support@relayguy.com
          </a>
          .
        </p>
      </LegalSection>

      <LegalSection title="Children">
        <p>
          RelayGuy is aimed at adults building and selling digital products. It is not intended for
          children under 16, and we do not knowingly collect their personal data.
        </p>
      </LegalSection>

      <LegalSection title="Changes">
        <p>
          If this policy changes in a material way, we will update the date at the top of this page.
          Continued use of RelayGuy after an update means you accept the revised policy.
        </p>
      </LegalSection>
    </LegalDocShell>
  )
}
