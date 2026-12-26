import { useState, type FormEvent } from "react"
import { useMutation } from "@tanstack/react-query"

import { Spin } from "@/components/common/spin"
import { protoBtn } from "@/lib/proto"
import { cn } from "@/lib/utils"
import { apiError } from "@/util/api-error"

interface EmailFormProps {
  button: string
  agree: string
  submit: (email: string) => Promise<void>
  /** "inline" puts the button beside the address on wider screens. */
  layout?: "stacked" | "inline"
}

export function EmailForm({
  button,
  agree,
  submit,
  layout = "stacked",
}: EmailFormProps) {
  const [email, setEmail] = useState("")
  const [consent, setConsent] = useState(false)
  const send = useMutation({ mutationFn: submit })
  const inline = layout === "inline"

  if (send.isSuccess) {
    return (
      <p role="status" className={inline ? "text-base" : "text-[14px]"}>
        Check your email and confirm your address.
      </p>
    )
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    send.mutate(email)
  }

  const address = (
    <input
      type="email"
      required
      autoComplete="email"
      value={email}
      onChange={(e) => setEmail(e.target.value)}
      placeholder="you@example.com"
      aria-label="Email address"
      className={cn(
        "w-full rounded-lg border border-border bg-muted px-3 py-2.5 text-[14px]",
        inline &&
          "min-w-0 flex-1 rounded-md border-border-strong bg-background px-4 py-3 text-base"
      )}
    />
  )
  const consentBox = (
    <label
      className={cn(
        "flex gap-2 text-[12.5px] text-muted-foreground",
        inline && "gap-3 text-sm text-pretty"
      )}
    >
      <input
        type="checkbox"
        required
        checked={consent}
        onChange={(e) => setConsent(e.target.checked)}
        className={inline ? "mt-0.5 size-4 shrink-0 accent-primary" : undefined}
      />
      {agree}
    </label>
  )
  const error = send.isError ? (
    <p
      role="alert"
      className={cn("text-destructive", inline ? "text-sm" : "text-[12.5px]")}
    >
      {apiError(send.error).message}
    </p>
  ) : null
  const submitButton = (
    <button
      type="submit"
      className={cn(protoBtn(), inline && "px-6 py-3 text-base")}
      disabled={send.isPending}
    >
      {send.isPending ? <Spin /> : null}
      {button}
    </button>
  )

  if (inline) {
    return (
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          {address}
          {submitButton}
        </div>
        {consentBox}
        {error}
      </form>
    )
  }

  return (
    <form onSubmit={onSubmit} className="space-y-2.5">
      {address}
      {consentBox}
      {error}
      {submitButton}
    </form>
  )
}
