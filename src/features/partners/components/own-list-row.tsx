import { X } from "lucide-react"
import { useFormContext } from "react-hook-form"

import type { CreatorEntry, CreatorListValues } from "@/features/partners/lib/creator-list"
import { fieldClass, labelClass } from "@/lib/proto"
import { cn } from "@/lib/utils"

interface OwnListRowProps {
  index: number
  /** Missing when this is the only creator. */
  onRemove?: () => void
}

const FIELDS: { key: keyof CreatorEntry; label: string; placeholder: string; className?: string }[] = [
  { key: "name", label: "Name", placeholder: "Sara Lim" },
  { key: "email", label: "Email", placeholder: "sara@example.com" },
  {
    key: "link",
    label: "YouTube or Instagram link (optional)",
    placeholder: "instagram.com/saracooks",
    className: "sm:col-span-2",
  },
]

export function OwnListRow({ index, onRemove }: OwnListRowProps) {
  const { register, formState } = useFormContext<CreatorListValues>()
  const errors = formState.errors.creators?.[index]

  return (
    <fieldset className="min-w-0 rounded-lg border border-border p-4">
      <legend className="sr-only">Creator {index + 1}</legend>
      {onRemove ? (
        <div className="mb-2 flex items-center justify-between gap-3">
          <span className="text-sm font-semibold" aria-hidden>
            Creator {index + 1}
          </span>
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove creator ${index + 1}`}
            className="grid size-9 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary"
          >
            <X className="size-4" />
          </button>
        </div>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2">
        {FIELDS.map(({ key, label, placeholder, className }) => {
          const id = `creator-${index}-${key}`
          const message = errors?.[key]?.message
          return (
            <div key={key} className={className}>
              <label htmlFor={id} className={labelClass}>
                {label}
              </label>
              <input
                id={id}
                type="text"
                inputMode={key === "email" ? "email" : key === "link" ? "url" : "text"}
                autoComplete="off"
                autoCapitalize={key === "name" ? "words" : "none"}
                spellCheck={false}
                placeholder={placeholder}
                className={cn(fieldClass, message && "border-destructive focus:border-destructive")}
                aria-invalid={Boolean(message)}
                aria-describedby={message ? `${id}-error` : undefined}
                {...register(`creators.${index}.${key}`)}
              />
              {message ? (
                <p id={`${id}-error`} className="mt-1 text-xs text-destructive">
                  {message}
                </p>
              ) : null}
            </div>
          )
        })}
      </div>
    </fieldset>
  )
}
