import { Link } from "react-router"

import { LegalDocShell, LegalSection } from "@/features/legal/components/legal-doc-shell"
import { ROUTES } from "@/constants/routes"
import { linkClass } from "@/lib/proto"

const LAST_UPDATED = "4 December 2026"

export function TermsPage() {
  return (
    <LegalDocShell
      title="Terms of Service"
      lastUpdated={LAST_UPDATED}
      intro={
        <p>
          These terms govern your use of RelayGuy (“Relay”), operated by{" "}
          <span className="text-foreground">San San Win, living in Bangkok, Thailand</span> (“we”,
          “us”). They cover how Relay works today — sign-in, paid plans, product build, Connections,
          publishing, outreach, and promotion — not features that are still coming soon. By creating
          an account or using Relay, you agree to these terms and our{" "}
          <Link to={ROUTES.privacy} className={linkClass}>
            Privacy Policy
          </Link>
          .
        </p>
      }
    >
      <LegalSection title="Who we are">
        <p>
          RelayGuy helps you build digital products, publish them (for example on Whop), distribute
          and promote them, and run partnership outreach. The service is operated by San San Win,
          living in Bangkok, Thailand.
        </p>
        <p>
          Questions about these terms:{" "}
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
          password. You must provide accurate account information and keep access secure. You are
          responsible for activity under your RelayGuy account.
        </p>
        <p>
          You must be old enough to form a binding contract in your jurisdiction and able to accept
          these terms. RelayGuy is aimed at adults building and selling digital products — not at
          children under 16.
        </p>
      </LegalSection>

      <LegalSection title="Subscriptions and payments">
        <p>
          Some RelayGuy features require a paid plan. Billing runs through{" "}
          <strong className="font-semibold text-foreground">Paddle</strong> as Merchant of Record.
          Prices, plan limits, and renewal timing are shown in the product at checkout and in your
          account. By starting a paid plan you authorize Paddle to charge the payment method you
          provide for the listed fees and applicable taxes.
        </p>
        <p>
          Subscriptions renew until you cancel through RelayGuy or Paddle’s customer tools (where
          available). Refunds, if any, follow our{" "}
          <Link to={ROUTES.refund} className={linkClass}>
            Refund policy
          </Link>{" "}
          (maximum 7 days from payment, subject to that policy) and applicable law. Plan changes take
          effect according to the timing shown in the app.
        </p>
        <p>
          Current plan prices are listed on our{" "}
          <Link to={ROUTES.pricing} className={linkClass}>
            Pricing
          </Link>{" "}
          page.
        </p>
      </LegalSection>

      <LegalSection title="Your content">
        <p>
          You keep ownership of the content you upload or create in RelayGuy — sources, product
          copy, assets, listings, outreach messages, and similar material (“Your Content”). You
          grant us a limited license to host, process, display, and transmit Your Content only as
          needed to operate RelayGuy for you (including AI generation, publishing, and promotion you
          trigger).
        </p>
        <p>
          You represent that you have the rights to use Your Content and that it does not infringe
          others’ rights or violate law. We do not claim ownership of Your Content.
        </p>
      </LegalSection>

      <LegalSection title="Connections and third-party posting">
        <p>
          In Connections you may link third-party accounts or paste API keys so RelayGuy can act on
          your behalf. Depending on what you enable, that can include Gmail, Whop, Pinterest,
          YouTube, TikTok, Instagram, beehiiv, Higgsfield, and AI provider keys.
        </p>
        <p>
          When you connect a service, you authorize RelayGuy to use those credentials to perform the
          actions you request. You remain responsible for complying with each platform’s terms. Those
          providers are independent; their availability and behavior are outside our control.
        </p>
      </LegalSection>

      <LegalSection title="AI usage and costs">
        <p>
          Product build, promotion, and related features may call AI providers using keys you supply.
          Usage billed by a provider against your own key is your responsibility. AI output can be
          wrong or incomplete — review it before you publish, promote, or rely on it commercially.
        </p>
      </LegalSection>

      <LegalSection title="Acceptable use">
        <p>You agree not to use RelayGuy to:</p>
        <ul className="mt-2 list-disc space-y-1.5 pl-5">
          <li>Break the law, or infringe intellectual property, privacy, or publicity rights</li>
          <li>Send spam, phishing, deceptive outreach, or abuse email/social platforms</li>
          <li>Upload malware, attempt unauthorized access, or disrupt RelayGuy or connected services</li>
          <li>
            Scrape, reverse engineer, or resell RelayGuy except as allowed by law or a written
            agreement with us
          </li>
          <li>Misrepresent your identity or affiliation when publishing or messaging</li>
        </ul>
        <p className="mt-3">
          We may suspend or terminate access if we reasonably believe you violated these terms or put
          RelayGuy, other users, or third parties at risk.
        </p>
      </LegalSection>

      <LegalSection title="Disconnecting and ending use">
        <p>
          You can disconnect third-party services in Connections at any time and stop using RelayGuy.
          Disconnecting stops new actions through that integration; content already posted on
          third-party platforms remains subject to those platforms. You may cancel a paid
          subscription as described in billing and the Refund policy.
        </p>
      </LegalSection>

      <LegalSection title="Service availability">
        <p>
          We aim to keep RelayGuy reliable but do not guarantee uninterrupted or error-free service.
          Features depend on third-party APIs (Google, Paddle, Whop, social platforms, AI providers,
          and others). Outages, rate limits, or policy changes on those services may affect what
          RelayGuy can do.
        </p>
      </LegalSection>

      <LegalSection title="Disclaimer and limitation of liability">
        <p>
          RelayGuy is provided “as is” and “as available,” without warranties of any kind, whether
          express or implied, including merchantability, fitness for a particular purpose, and
          non-infringement, to the fullest extent permitted by law.
        </p>
        <p>
          To the fullest extent permitted by law, San San Win and operators of RelayGuy are not
          liable for indirect, incidental, special, consequential, or punitive damages, or for lost
          profits, revenue, data, or goodwill, arising from your use of RelayGuy or connected
          services. Our total liability for claims relating to RelayGuy in any twelve-month period is
          limited to the greater of (a) the amounts you paid us for RelayGuy in that period or (b)
          USD $50.
        </p>
        <p>
          Some jurisdictions do not allow certain limitations; in those places, our liability is
          limited to the maximum extent allowed.
        </p>
      </LegalSection>

      <LegalSection title="Changes">
        <p>
          If these terms change in a material way, we will update the date at the top of this page.
          Continued use of RelayGuy after an update means you accept the revised terms. If you do not
          agree, stop using RelayGuy and cancel any paid plan.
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
      </LegalSection>
    </LegalDocShell>
  )
}
