import { ExternalLink } from "lucide-react"
import { useState } from "react"

import { Spin } from "@/components/common/spin"
import { fieldClass, kvClass, labelClass, protoBtn } from "@/lib/proto"
import { SERVICE_KEY_HELP } from "@/shared/catalog/relay-catalog"
import { startGmailConnect } from "@/shared/services/gmail.service"
import { startPinterestConnect } from "@/shared/services/pinterest.service"
import { startReachConnect, type ReachPlatform } from "@/shared/services/reach.service"
import { useConnectServiceMutation } from "@/shared/queries/workspace.query"
import { useUiStore } from "@/shared/stores/ui.store"
import type { ServiceCatalogItem } from "@/shared/types/relay"
import { apiError } from "@/util/api-error"

const REACH_PLATFORMS = new Set<string>(["youtube", "tiktok", "instagram"])

interface ConnectModalBodyProps {
  service: ServiceCatalogItem
}

export function openConnectModal(service: ServiceCatalogItem) {
  const { openModal, showToast } = useUiStore.getState()
  if (service.comingSoon) {
    showToast(`${service.name} is coming soon.`)
    return
  }
  if (service.kind === "guided") {
    showToast(`${service.name} has no API. RelayGuy guides you when you publish.`)
    return
  }
  openModal({
    title: service.kind === "oauth" ? `Connect ${service.name}` : `Add your ${service.name} key`,
    body: <ConnectModalBody service={service} />,
  })
}

function keyLabel(serviceId: string) {
  if (serviceId === "llm" || serviceId === "img") return "Gemini API key"
  if (serviceId === "whop") return "Whop API key"
  if (serviceId === "higgsfield") return "Higgsfield API key"
  if (serviceId === "elevenlabs") return "ElevenLabs API key"
  if (serviceId === "beehiiv") return "beehiiv API key"
  return "API key"
}

function keyHelp(serviceId: string) {
  if (serviceId === "llm") {
    return "Paste a Google Gemini API key (starts with AIza… or AQ.…) so RelayGuy can index your sources and write your product."
  }
  if (serviceId === "img") {
    return "Paste a Google Gemini API key (starts with AIza… or AQ.…) so RelayGuy can generate custom covers and section graphics."
  }
  if (serviceId === "whop") {
    return "Create an API key in your Whop dashboard under Developer, with permission to manage products, plans and webhooks, then paste it here. RelayGuy checks it and sets up sale tracking for you. Whop takes its own fee per sale."
  }
  if (serviceId === "higgsfield") {
    return "In the Higgsfield Console, create an API key. Paste the Key ID, a colon, then the Secret — for example abc123:xyz789. Optional — Shorts are made free on RelayGuy without it."
  }
  if (serviceId === "elevenlabs") {
    return "Paste your ElevenLabs API key (xi-…). Optional for Promote — Higgsfield can generate audio on its own."
  }
  if (serviceId === "beehiiv") {
    return "Requires a paid beehiiv plan for API access. In beehiiv go to Settings → API, create a key, and paste it here. RelayGuy lists your publications and links the lead-magnet channel — it never invents open or click rates."
  }
  return "Paste your provider API key below."
}

function ConnectModalBody({ service }: ConnectModalBodyProps) {
  const connect = useConnectServiceMutation()
  const closeModal = useUiStore((state) => state.closeModal)
  const showToast = useUiStore((state) => state.showToast)
  const [keyValue, setKeyValue] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [redirecting, setRedirecting] = useState(false)

  const can =
    service.kind === "oauth"
      ? service.id === "gmail"
        ? "Send the emails you approve, check new mail for replies, bounces and unsubscribes"
        : service.id === "pinterest"
          ? "Create boards and pins, manage a capped paid test campaign"
          : REACH_PLATFORMS.has(service.id)
            ? "Post the Shorts you schedule on Promote, one a day"
            : service.id === "whop"
              ? "Create products and checkout links, set affiliate and partner shares, read sales"
              : "Create and update listings, read stats"
      : ""
  const cannot =
    service.id === "gmail"
      ? "Keep the content of unrelated mail, send anything you did not approve"
      : service.id === "pinterest"
        ? "Spend more than the $50 hard stop without your action; invent click metrics"
        : REACH_PLATFORMS.has(service.id)
          ? "Post anything without Schedule; invent view counts"
          : "Change payouts, delete your account"

  function connectGmail() {
    setRedirecting(true)
    startGmailConnect()
      .then((result) => {
        window.location.assign(result.authorizationUrl)
      })
      .catch((error: unknown) => {
        setRedirecting(false)
        showToast(apiError(error).message)
      })
  }

  function connectPinterest() {
    setRedirecting(true)
    startPinterestConnect()
      .then((result) => {
        window.location.assign(result.authorizationUrl)
      })
      .catch((error: unknown) => {
        setRedirecting(false)
        showToast(apiError(error).message)
      })
  }

  function connectReach() {
    setRedirecting(true)
    startReachConnect(service.id as ReachPlatform)
      .then((result) => {
        window.location.assign(result.authorizationUrl)
      })
      .catch((error: unknown) => {
        setRedirecting(false)
        showToast(apiError(error).message)
      })
  }

  function finish(label: string, credential?: string) {
    setError(null)
    connect.mutate(
      { id: service.id, label, credential },
      {
        onError: (err) => setError(apiError(err).message),
        onSuccess: () => {
          closeModal()
          showToast(`${service.name} connected.`)
        },
      }
    )
  }

  const actionsClass = "mt-[22px] flex flex-wrap justify-end gap-2.5"

  if (service.kind === "oauth") {
    return (
      <>
        <p className="mb-3.5 text-[13px] text-muted-foreground">
          {service.does} You’ll be sent to {service.name} to approve RelayGuy.
        </p>
        <div className={kvClass}>
          <span className="text-muted-foreground">RelayGuy can</span>
          <b>{can}</b>
        </div>
        <div className={kvClass}>
          <span className="text-muted-foreground">RelayGuy cannot</span>
          <b>{cannot}</b>
        </div>
        <div className={kvClass}>
          <span className="text-muted-foreground">Their fee</span>
          <b>{service.price}</b>
        </div>
        <div className={actionsClass}>
          <button type="button" className={protoBtn({ variant: "ghost" })} onClick={closeModal}>
            Cancel
          </button>
          <button
            type="button"
            className={protoBtn()}
            disabled={connect.isPending || redirecting}
            onClick={() =>
              service.id === "gmail"
                ? connectGmail()
                : service.id === "pinterest"
                  ? connectPinterest()
                  : REACH_PLATFORMS.has(service.id)
                    ? connectReach()
                    : finish("Connected")
            }
          >
            {connect.isPending || redirecting ? <Spin /> : null} Continue to {service.name}
          </button>
        </div>
      </>
    )
  }

  return (
    <>
      <p className="mb-3.5 text-[13px] text-muted-foreground">
        {service.does}{" "}
        {service.id === "whop" ? "" : `Billed by your provider at ${service.price.toLowerCase()}.`}{" "}
        {keyHelp(service.id)}
      </p>
      <div>
        <label className={labelClass} htmlFor="k1">
          {keyLabel(service.id)}
        </label>
        <input
          id="k1"
          className={fieldClass}
          type="password"
          placeholder={
            service.id === "llm" || service.id === "img"
              ? "AIza… or AQ.…"
              : service.id === "whop"
                ? "apik_…"
                : service.id === "higgsfield"
                  ? "keyid:secret"
                  : service.id === "elevenlabs"
                    ? "xi-…"
                    : service.id === "beehiiv"
                      ? "beehiiv API key"
                      : "sk-…"
          }
          value={keyValue}
          onChange={(event) => {
            setKeyValue(event.target.value)
            if (error) setError(null)
          }}
        />
        {error ? (
          <p role="alert" className="mt-1.5 text-[12.5px] font-medium text-destructive">
            {error}
          </p>
        ) : null}
      </div>
      {SERVICE_KEY_HELP[service.id] ? (
        <div className="mt-3 rounded-lg border border-border bg-muted/60 p-3 text-[12px] text-muted-foreground">
          <div className="flex items-center justify-between gap-2">
            <b className="text-foreground">Where do I get this key?</b>
            <a
              href={SERVICE_KEY_HELP[service.id].url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
            >
              {SERVICE_KEY_HELP[service.id].linkLabel}
              <ExternalLink className="size-3" />
            </a>
          </div>
          <ol className="mt-1.5 list-decimal space-y-1 pl-4 leading-relaxed">
            {SERVICE_KEY_HELP[service.id].steps.map((stepText) => (
              <li key={stepText}>{stepText}</li>
            ))}
          </ol>
        </div>
      ) : null}
      <div className={actionsClass}>
        <button type="button" className={protoBtn({ variant: "ghost" })} onClick={closeModal}>
          Cancel
        </button>
        <button
          type="button"
          className={protoBtn()}
          disabled={connect.isPending}
          onClick={() => {
            const trimmed = keyValue.trim()
            if (trimmed.length < 6) {
              setError("Paste a key first.")
              return
            }
            if ((service.id === "llm" || service.id === "img") && trimmed.startsWith("sk-")) {
              setError(
                "Requires a Google Gemini API key (AIza… or AQ.…), not an OpenAI sk-… key."
              )
              return
            }
            if (service.id === "higgsfield" && !trimmed.includes(":") && !trimmed.includes("/")) {
              setError("Paste your Higgsfield Key ID and Secret separated by a colon (keyid:secret).")
              return
            }
            const label =
              service.id === "higgsfield"
                ? `${trimmed.split(/[:/]/)[0]?.slice(0, 4) ?? "hf"}••••`
                : `${trimmed.slice(0, 3)}••••${trimmed.slice(-3)}`
            finish(label, trimmed)
          }}
        >
          {connect.isPending ? <Spin /> : null} Test and save
        </button>
      </div>
    </>
  )
}
