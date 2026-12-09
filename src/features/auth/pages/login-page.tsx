import { useState } from "react"
import { ArrowLeft, Copy } from "lucide-react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { Link, useNavigate } from "react-router"
import { z } from "zod"

import { Spin } from "@/components/common/spin"
import { GoogleSignInButton } from "@/features/auth/components/google-sign-in-button"
import { ROUTES } from "@/constants/routes"
import { fieldClass, protoBtn } from "@/lib/proto"
import { useLoginMutation } from "@/shared/queries/auth.query"
import { useUiStore } from "@/shared/stores/ui.store"
import { apiError } from "@/util/api-error"
import { isInAppBrowser } from "@/util/in-app-browser"

const schema = z.object({
  email: z.email("Enter a valid email"),
  password: z.string().min(8, "Use at least 8 characters"),
})

type FormValues = z.infer<typeof schema>

export function LoginPage() {
  const inAppBrowser = isInAppBrowser()
  const [mode, setMode] = useState<"google" | "password">(inAppBrowser ? "password" : "google")
  const navigate = useNavigate()
  const login = useLoginMutation()
  const showToast = useUiStore((s) => s.showToast)
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  })

  function copyCurrentLink() {
    if (typeof window === "undefined") return
    void navigator.clipboard?.writeText(window.location.href).then(
      () => showToast("Link copied. Paste it into Safari or Chrome."),
      () => showToast("Copy the URL from the menu and open in Safari or Chrome."),
    )
  }

  function onSubmit(values: FormValues) {
    login.mutate(values, {
      onSuccess: () => {
        showToast("Welcome back.")
        void navigate(ROUTES.start)
      },
      onError: (error) => showToast(apiError(error).message),
    })
  }

  if (mode === "password") {
    return (
      <div>
        {!inAppBrowser ? (
          <button
            type="button"
            onClick={() => setMode("google")}
            className="mb-3 inline-flex cursor-pointer items-center gap-1.5 text-[13px] text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            Back to Google sign-in
          </button>
        ) : null}
        <h1 className="mb-1.5 text-2xl">Sign in with password</h1>
        <p className="mb-[18px] text-[13px] text-muted-foreground">
          Use the email and password from signup, or the password you set in Profile.
        </p>

        <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-3">
          <label className="grid gap-1.5">
            <span className="text-[13px]">Email</span>
            <input
              className={fieldClass}
              type="email"
              autoComplete="email"
              autoFocus
              {...form.register("email")}
            />
            {form.formState.errors.email ? (
              <span className="text-[13px] text-destructive">
                {form.formState.errors.email.message}
              </span>
            ) : null}
          </label>
          <label className="grid gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px]">Password</span>
              <Link
                to={ROUTES.forgotPassword}
                className="text-[12px] text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <input
              className={fieldClass}
              type="password"
              autoComplete="current-password"
              {...form.register("password")}
            />
            {form.formState.errors.password ? (
              <span className="text-[13px] text-destructive">
                {form.formState.errors.password.message}
              </span>
            ) : null}
          </label>
          <button type="submit" className={protoBtn()} disabled={login.isPending}>
            {login.isPending ? <Spin /> : null}
            Sign in
          </button>
        </form>
        {inAppBrowser ? (
          <div className="mt-4 rounded-lg border border-border bg-muted/60 p-3 text-[12.5px] text-muted-foreground">
            <p className="font-medium text-foreground">Open in your browser for Google sign-in</p>
            <p className="mt-0.5">
              In-app browsers block Google sign-in. Use email &amp; password above, or copy this link
              to open in Safari or Chrome.
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={copyCurrentLink}
                className={protoBtn({ variant: "soft", size: "md" })}
              >
                <Copy className="size-3.5" /> Copy link
              </button>
              <Link
                to={ROUTES.signup}
                className="text-[12.5px] underline-offset-4 hover:text-foreground hover:underline"
              >
                Create account with email
              </Link>
            </div>
          </div>
        ) : null}
      </div>
    )
  }

  return (
    <div>
      <h1 className="mb-1.5 text-2xl">Sign in</h1>
      <p className="mb-[18px] text-[13px] text-muted-foreground">
        Continue with Google, or create an email account if Google is blocked in an in-app browser.
        No trial.
      </p>

      <GoogleSignInButton onSuccess={() => void navigate(ROUTES.start)} />

      <div className="mt-5 flex flex-col items-center gap-2 text-center">
        <Link
          to={ROUTES.signup}
          className="cursor-pointer text-[13px] text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
        >
          Create account with email
        </Link>
        <button
          type="button"
          onClick={() => setMode("password")}
          className="cursor-pointer text-[13px] text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
        >
          Already set a password?
        </button>
      </div>

      <p className="mt-4 text-center text-[12px] text-muted-foreground">
        <Link
          to={ROUTES.pricing}
          className="underline-offset-4 transition-colors hover:text-foreground hover:underline"
        >
          Pricing
        </Link>
        <span className="mx-1.5 text-border">·</span>
        <Link
          to={ROUTES.terms}
          className="underline-offset-4 transition-colors hover:text-foreground hover:underline"
        >
          Terms
        </Link>
        <span className="mx-1.5 text-border">·</span>
        <Link
          to={ROUTES.privacy}
          className="underline-offset-4 transition-colors hover:text-foreground hover:underline"
        >
          Privacy
        </Link>
        <span className="mx-1.5 text-border">·</span>
        <Link
          to={ROUTES.refund}
          className="underline-offset-4 transition-colors hover:text-foreground hover:underline"
        >
          Refunds
        </Link>
      </p>
    </div>
  )
}
