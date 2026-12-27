import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"

import { Spin } from "@/components/common/spin"
import { fieldClass, labelClass, protoBtn } from "@/lib/proto"
import { cn } from "@/lib/utils"
import { useUpdateAffiliateRateMutation } from "@/shared/queries/product.query"
import { useUiStore } from "@/shared/stores/ui.store"
import { apiError } from "@/util/api-error"

const schema = z.object({
  percent: z
    .string()
    .trim()
    .refine((value) => /^\d{1,3}(\.\d{1,2})?$/.test(value) && Number(value) >= 1 && Number(value) <= 100, {
      message: "Enter a number from 1 to 100",
    }),
})

type AffiliateRateValues = z.infer<typeof schema>

interface AffiliateRateFormProps {
  productId: string
  percent: number
  onDone: () => void
}

export function AffiliateRateForm({ productId, percent, onDone }: AffiliateRateFormProps) {
  const updateRate = useUpdateAffiliateRateMutation(productId)
  const showToast = useUiStore((state) => state.showToast)
  const form = useForm<AffiliateRateValues>({
    resolver: zodResolver(schema),
    defaultValues: { percent: String(percent) },
  })
  const error = form.formState.errors.percent?.message

  function onSubmit(values: AffiliateRateValues) {
    updateRate.mutate(Number(values.percent), {
      onSuccess: (saved) => {
        showToast(`Affiliate commission is now ${saved.percent}%.`)
        onDone()
      },
      onError: (failure) => showToast(apiError(failure).message),
    })
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <label className={labelClass} htmlFor="affiliate-rate">
        Commission % for each sale
      </label>
      <input
        id="affiliate-rate"
        data-autofocus
        type="text"
        inputMode="decimal"
        autoComplete="off"
        className={cn(fieldClass, error && "border-destructive focus:border-destructive")}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? "affiliate-rate-error" : "affiliate-rate-note"}
        {...form.register("percent")}
      />
      {error ? (
        <p id="affiliate-rate-error" className="mt-1 text-xs text-destructive">
          {error}
        </p>
      ) : null}
      <p id="affiliate-rate-note" className="mt-3 text-sm text-pretty text-muted-foreground">
        Changes here, on your Whop listing and in the affiliate pitch. Tell creators who already have the
        old %.
      </p>
      <div className="mt-4 flex flex-wrap justify-end gap-3 py-3 md:pb-0">
        <button type="button" className={protoBtn({ variant: "ghost" })} onClick={onDone}>
          Cancel
        </button>
        <button type="submit" className={protoBtn()} disabled={updateRate.isPending}>
          {updateRate.isPending ? <Spin /> : null} Save
        </button>
      </div>
    </form>
  )
}
