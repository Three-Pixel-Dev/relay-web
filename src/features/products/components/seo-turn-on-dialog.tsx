import { useState } from "react"

import { fieldClass, labelClass, protoBtn } from "@/lib/proto"
import { cn } from "@/lib/utils"
import { useUiStore } from "@/shared/stores/ui.store"

export interface SeoCustomTitles {
  titleA: string
  titleB: string
}

const TITLE_LIMIT = 80

export function openSeoTurnOnDialog(onConfirm: (titles?: SeoCustomTitles) => void) {
  useUiStore.getState().openModal({
    title: "Turn on Marketplace search",
    body: <SeoTurnOnDialog onConfirm={onConfirm} />,
  })
}

function SeoTurnOnDialog({ onConfirm }: { onConfirm: (titles?: SeoCustomTitles) => void }) {
  const closeModal = useUiStore((state) => state.closeModal)
  const [mode, setMode] = useState<"normal" | "custom">("normal")
  const [titleA, setTitleA] = useState("")
  const [titleB, setTitleB] = useState("")
  const [error, setError] = useState("")

  function submit() {
    if (mode === "normal") {
      closeModal()
      onConfirm()
      return
    }
    const a = titleA.trim().replace(/\s+/g, " ")
    const b = titleB.trim().replace(/\s+/g, " ")
    if (!a || !b) {
      setError("Enter both Title A and Title B.")
      return
    }
    if (a.length > TITLE_LIMIT || b.length > TITLE_LIMIT) {
      setError("Each title must be 80 characters or fewer.")
      return
    }
    if (a.toLowerCase() === b.toLowerCase()) {
      setError("Title A and Title B need to be different.")
      return
    }
    closeModal()
    onConfirm({ titleA: a, titleB: b })
  }

  return (
    <form
      className="mt-3 grid gap-3"
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
    >
      <p className="text-[13px] leading-relaxed text-muted-foreground">
        Title A runs first, then Title B. The title with more clicks stays on your listing.
      </p>
      <fieldset className="grid gap-2.5">
        <legend className="sr-only">How to choose the two titles</legend>
        <Choice
          name="seo-title-mode"
          checked={mode === "normal"}
          onSelect={() => {
            setMode("normal")
            setError("")
          }}
          title="Normal way"
          detail="RelayGuy writes Title A and Title B from your product."
        />
        <Choice
          name="seo-title-mode"
          checked={mode === "custom"}
          onSelect={() => {
            setMode("custom")
            setError("")
          }}
          title="Add 2 titles yourself"
          detail="Type both titles. The same test, clocks, and winner still run."
        />
      </fieldset>
      {mode === "custom" ? (
        <div className="grid gap-3">
          <TitleField
            id="seo-title-a"
            label="Title A"
            value={titleA}
            onChange={(value) => {
              setTitleA(value)
              setError("")
            }}
          />
          <TitleField
            id="seo-title-b"
            label="Title B"
            value={titleB}
            onChange={(value) => {
              setTitleB(value)
              setError("")
            }}
          />
        </div>
      ) : null}
      {error ? (
        <p className="text-[13px] text-destructive" role="alert">
          {error}
        </p>
      ) : null}
      <div className="mt-1 flex flex-wrap justify-end gap-2.5">
        <button type="button" className={protoBtn({ variant: "ghost" })} onClick={closeModal}>
          Cancel
        </button>
        <button type="submit" className={protoBtn()}>
          Turn on
        </button>
      </div>
    </form>
  )
}

function Choice({
  name,
  checked,
  onSelect,
  title,
  detail,
}: {
  name: string
  checked: boolean
  onSelect: () => void
  title: string
  detail: string
}) {
  return (
    <label
      className={cn(
        "flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border-[1.5px] border-border bg-muted/40 px-3 py-3",
        checked && "border-primary bg-primary/10"
      )}
    >
      <input
        className="mt-1 size-4 accent-primary"
        type="radio"
        name={name}
        checked={checked}
        onChange={onSelect}
      />
      <span>
        <span className="block text-[14px] font-semibold text-foreground">{title}</span>
        <span className="mt-0.5 block text-[12.5px] leading-relaxed text-muted-foreground">{detail}</span>
      </span>
    </label>
  )
}

function TitleField({
  id,
  label,
  value,
  onChange,
}: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <label className={cn(labelClass, "mb-0")} htmlFor={id}>
          {label}
        </label>
        <span className="text-[12px] text-muted-foreground">
          {value.trim().length}/{TITLE_LIMIT}
        </span>
      </div>
      <input
        id={id}
        className={fieldClass}
        value={value}
        maxLength={TITLE_LIMIT}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  )
}
