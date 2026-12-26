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
}

export function EmailForm({ button, agree, submit }: EmailFormProps) {
  const [email, setEmail] = useState("")
  const [consent, setConsent] = useState(false)
  const send = useMutation({ mutationFn: submit })

  if (send.isSuccess) {
    return (
      <p role="status" className="text-base">
        Check your email and confirm your address.
      </p>
    )
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    send.mutate(email)
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row md:max-lg:flex-col">
        <input
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          aria-label="Email address"
          className="w-full min-w-0 flex-1 rounded-md border border-border-strong bg-background px-4 py-3 text-base"
        />
        <button
          type="submit"
          className={cn(protoBtn(), "px-6 py-3 text-base")}
          disabled={send.isPending}
        >
          {send.isPending ? <Spin /> : null}
          {button}
        </button>
      </div>
      <label className="flex gap-3 text-sm text-pretty text-muted-foreground">
        <input
          type="checkbox"
          required
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-0.5 size-4 shrink-0 accent-primary"
        />
        {agree}
      </label>
      {send.isError ? (
        <p role="alert" className="text-sm text-destructive">
          {apiError(send.error).message}
        </p>
      ) : null}
    </form>
  )
}
