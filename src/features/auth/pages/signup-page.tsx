import { useState } from "react"
import { ArrowLeft, Copy } from "lucide-react"
import { isInAppBrowser } from "@/util/in-app-browser"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { Link, useNavigate } from "react-router"
import { z } from "zod"

import { Spin } from "@/components/common/spin"
import { ROUTES } from "@/constants/routes"
import { fieldClass, protoBtn } from "@/lib/proto"
import {
  useRequestSignupOtpMutation,
  useSignupMutation,
  useVerifySignupOtpMutation,
} from "@/shared/queries/auth.query"
import { useUiStore } from "@/shared/stores/ui.store"
import { apiError } from "@/util/api-error"

const emailSchema = z.object({
  email: z.email("Enter a valid email"),
})

const otpSchema = z.object({
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter the 6-digit code from your email"),
})

const passwordSchema = z
  .object({
    name: z.string().trim().min(1, "Enter your name").max(150, "Keep it under 150 characters"),
    password: z.string().min(8, "Use at least 8 characters").max(100),
    confirmPassword: z.string().min(8, "Use at least 8 characters"),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  })

type EmailValues = z.infer<typeof emailSchema>
type OtpValues = z.infer<typeof otpSchema>
type PasswordValues = z.infer<typeof passwordSchema>
type Step = "email" | "otp" | "password"

export function SignupPage() {
  const [step, setStep] = useState<Step>("email")
  const [email, setEmail] = useState("")
  const [otp, setOtp] = useState("")
  const navigate = useNavigate()
  const showToast = useUiStore((s) => s.showToast)

  const requestOtp = useRequestSignupOtpMutation()
  const verifyOtp = useVerifySignupOtpMutation()
  const signup = useSignupMutation()

  const emailForm = useForm<EmailValues>({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: "" },
  })
  const otpForm = useForm<OtpValues>({
    resolver: zodResolver(otpSchema),
    defaultValues: { otp: "" },
  })
  const passwordForm = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { name: "", password: "", confirmPassword: "" },
  })

  function onEmailSubmit(values: EmailValues) {
    const normalized = values.email.trim().toLowerCase()
    requestOtp.mutate(normalized, {
      onSuccess: () => {
        setEmail(normalized)
        setStep("otp")
        otpForm.reset({ otp: "" })
        showToast("Check your email for a verification code.")
      },
      onError: (error) => showToast(apiError(error).message),
    })
  }

  function onOtpSubmit(values: OtpValues) {
    const code = values.otp.trim()
    verifyOtp.mutate(
      { email, otp: code },
      {
        onSuccess: () => {
          setOtp(code)
          setStep("password")
          passwordForm.reset({ name: "", password: "", confirmPassword: "" })
        },
        onError: (error) => showToast(apiError(error).message),
      },
    )
  }

  function onPasswordSubmit(values: PasswordValues) {
    signup.mutate(
      {
        email,
        otp,
        name: values.name.trim(),
        password: values.password,
      },
      {
        onSuccess: () => {
          showToast("Welcome to RelayGuy.")
          void navigate(ROUTES.start)
        },
        onError: (error) => showToast(apiError(error).message),
      },
    )
  }

  function resendCode() {
    requestOtp.mutate(email, {
      onSuccess: () => showToast("We sent a new verification code."),
      onError: (error) => showToast(apiError(error).message),
    })
  }

  if (step === "otp") {
    return (
      <div>
        <button
          type="button"
          onClick={() => setStep("email")}
          className="mb-3 inline-flex cursor-pointer items-center gap-1.5 text-[13px] text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          Change email
        </button>
        <h1 className="mb-1.5 text-2xl">Enter verification code</h1>
        <p className="mb-[18px] text-[13px] text-muted-foreground">
          We sent a 6-digit code to <span className="text-foreground">{email}</span>. It expires in
          about 10 minutes.
        </p>

        <form onSubmit={otpForm.handleSubmit(onOtpSubmit)} className="grid gap-3">
          <label className="grid gap-1.5">
            <span className="text-[13px]">Code</span>
            <input
              className={fieldClass}
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              autoFocus
              maxLength={6}
              {...otpForm.register("otp")}
            />
            {otpForm.formState.errors.otp ? (
              <span className="text-[13px] text-destructive">
                {otpForm.formState.errors.otp.message}
              </span>
            ) : null}
          </label>
          <button type="submit" className={protoBtn()} disabled={verifyOtp.isPending}>
            {verifyOtp.isPending ? <Spin /> : null}
            Continue
          </button>
        </form>

        <p className="mt-4 text-center text-[13px] text-muted-foreground">
          <button
            type="button"
            onClick={resendCode}
            disabled={requestOtp.isPending}
            className="cursor-pointer underline-offset-4 transition-colors hover:text-foreground hover:underline disabled:opacity-60"
          >
            {requestOtp.isPending ? "Sending…" : "Resend code"}
          </button>
        </p>
      </div>
    )
  }

  if (step === "password") {
    return (
      <div>
        <button
          type="button"
          onClick={() => setStep("otp")}
          className="mb-3 inline-flex cursor-pointer items-center gap-1.5 text-[13px] text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          Back to code
        </button>
        <h1 className="mb-1.5 text-2xl">Create your password</h1>
        <p className="mb-[18px] text-[13px] text-muted-foreground">
          Finish signup for <span className="text-foreground">{email}</span>. No Google needed —
          works in in-app browsers.
        </p>

        <form onSubmit={passwordForm.handleSubmit(onPasswordSubmit)} className="grid gap-3">
          <label className="grid gap-1.5">
            <span className="text-[13px]">Name</span>
            <input
              className={fieldClass}
              type="text"
              autoComplete="name"
              autoFocus
              {...passwordForm.register("name")}
            />
            {passwordForm.formState.errors.name ? (
              <span className="text-[13px] text-destructive">
                {passwordForm.formState.errors.name.message}
              </span>
            ) : null}
          </label>
          <label className="grid gap-1.5">
            <span className="text-[13px]">Password</span>
            <input
              className={fieldClass}
              type="password"
              autoComplete="new-password"
              {...passwordForm.register("password")}
            />
            {passwordForm.formState.errors.password ? (
              <span className="text-[13px] text-destructive">
                {passwordForm.formState.errors.password.message}
              </span>
            ) : null}
          </label>
          <label className="grid gap-1.5">
            <span className="text-[13px]">Confirm password</span>
            <input
              className={fieldClass}
              type="password"
              autoComplete="new-password"
              {...passwordForm.register("confirmPassword")}
            />
            {passwordForm.formState.errors.confirmPassword ? (
              <span className="text-[13px] text-destructive">
                {passwordForm.formState.errors.confirmPassword.message}
              </span>
            ) : null}
          </label>
          <button type="submit" className={protoBtn()} disabled={signup.isPending}>
            {signup.isPending ? <Spin /> : null}
            Create account
          </button>
        </form>
      </div>
    )
  }

  return (
    <div>
      <h1 className="mb-1.5 text-2xl">Create account</h1>
      <p className="mb-[18px] text-[13px] text-muted-foreground">
        Sign up with email and a verification code. Works when Google Sign-In is blocked in
        Facebook, Instagram, or TikTok browsers.
      </p>
      {isInAppBrowser() ? (
        <div className="mb-4 rounded-lg border border-border bg-muted/60 p-3 text-[12.5px] text-muted-foreground">
          <p className="font-medium text-foreground">Open in your browser for Google sign-in</p>
          <p className="mt-0.5">
            Sign up with email below, or copy this link to open in Safari or Chrome.
          </p>
          <button
            type="button"
            onClick={() =>
              void navigator.clipboard?.writeText(window.location.href).then(
                () => showToast("Link copied. Paste it into Safari or Chrome."),
                () => showToast("Copy the URL from the menu and open in Safari or Chrome."),
              )
            }
            className={`${protoBtn({ variant: "soft", size: "md" })} mt-2`}
          >
            <Copy className="size-3.5" /> Copy link
          </button>
        </div>
      ) : null}

      <form onSubmit={emailForm.handleSubmit(onEmailSubmit)} className="grid gap-3">
        <label className="grid gap-1.5">
          <span className="text-[13px]">Email</span>
          <input
            className={fieldClass}
            type="email"
            autoComplete="email"
            autoFocus
            {...emailForm.register("email")}
          />
          {emailForm.formState.errors.email ? (
            <span className="text-[13px] text-destructive">
              {emailForm.formState.errors.email.message}
            </span>
          ) : null}
        </label>
        <button type="submit" className={protoBtn()} disabled={requestOtp.isPending}>
          {requestOtp.isPending ? <Spin /> : null}
          Send verification code
        </button>
      </form>

      <p className="mt-4 text-center text-[13px] text-muted-foreground">
        Already have an account?{" "}
        <Link
          to={ROUTES.login}
          className="underline-offset-4 transition-colors hover:text-foreground hover:underline"
        >
          Sign in
        </Link>
      </p>
    </div>
  )
}
