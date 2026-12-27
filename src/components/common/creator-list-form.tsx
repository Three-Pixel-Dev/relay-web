import { useMemo, useState, type ClipboardEvent } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Plus, Upload } from "lucide-react"
import { FormProvider, useFieldArray, useForm, useWatch } from "react-hook-form"

import { Spin } from "@/components/common/spin"
import { CreatorListRow } from "@/components/common/creator-list-row"
import {
  creatorListSchema,
  EMPTY_CREATOR,
  isBlank,
  MAX_IMPORT,
  onlyNew,
  readCreators,
  type CreatorEntry,
  type CreatorListValues,
  type KnownCreator,
} from "@/lib/creator-list"
import { protoBtn } from "@/lib/proto"
import { cn } from "@/lib/utils"

interface CreatorListFormProps {
  /** Creators already saved, so they are not entered again. */
  known: KnownCreator[]
  intro: string
  saving: boolean
  onSave: (creators: CreatorEntry[]) => void
  onCancel: () => void
}

const people = (count: number) => `${count} creator${count === 1 ? "" : "s"}`

/** Creators typed by hand, pasted from a spreadsheet or read from a CSV. */
export function CreatorListForm({ known, intro, saving, onSave, onCancel }: CreatorListFormProps) {
  const schema = useMemo(() => creatorListSchema(known), [known])
  const form = useForm<CreatorListValues>({
    resolver: zodResolver(schema),
    defaultValues: { creators: [EMPTY_CREATOR] },
  })
  const { fields, append, remove, replace } = useFieldArray({ control: form.control, name: "creators" })
  const creators = useWatch({ control: form.control, name: "creators" })
  const count = creators.filter((entry) => !isBlank(entry)).length
  const [importNote, setImportNote] = useState("")

  function importText(text: string) {
    const { entries, withoutEmail } = readCreators(text)
    if (!entries.length) {
      setImportNote("No email addresses found. Each line needs an email.")
      return
    }
    const current = form.getValues("creators").filter((entry) => !isBlank(entry))
    const fresh = onlyNew(entries, current, known)
    const added = fresh.slice(0, MAX_IMPORT)
    if (added.length) replace([...current, ...added])

    const repeated = entries.length - fresh.length
    setImportNote(
      [
        added.length ? `${people(added.length)} filled in below.` : "Nobody new to add.",
        repeated ? `${repeated} already in your list or repeated.` : "",
        withoutEmail ? `${withoutEmail} without an email left out.` : "",
        fresh.length > added.length ? `${fresh.length - added.length} left: add these first, then upload again.` : "",
      ]
        .filter(Boolean)
        .join(" ")
    )
  }

  async function onFile(input: HTMLInputElement) {
    const file = input.files?.[0]
    if (!file) return
    try {
      importText(await file.text())
    } catch {
      setImportNote("This file could not be read. Save it as a CSV and try again.")
    }
    input.value = ""
  }

  /** A pasted list fills the rows; a single value goes into the field as usual. */
  function onPaste(event: ClipboardEvent) {
    const text = event.clipboardData.getData("text").trim()
    if (!text.includes("@") || !/[\n\t,;]/.test(text)) return
    event.preventDefault()
    importText(text)
  }

  function onSubmit(values: CreatorListValues) {
    onSave(values.creators.filter((entry) => !isBlank(entry)))
  }

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <p className="mb-4 text-sm text-pretty text-muted-foreground">{intro}</p>

        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-muted p-4">
          <div className="min-w-0 flex-1 basis-56">
            <p className="text-sm font-semibold">Have a list already?</p>
            <p className="text-sm text-pretty text-muted-foreground">
              Upload a CSV, or copy rows from a spreadsheet and paste them into any field.
            </p>
          </div>
          <label
            className={cn(
              protoBtn({ variant: "ghost" }),
              "relative cursor-pointer bg-card has-focus-visible:outline-2 has-focus-visible:outline-primary"
            )}
          >
            <Upload className="size-4" aria-hidden /> Upload CSV
            <input
              type="file"
              accept=".csv,.txt"
              className="sr-only"
              onChange={(event) => void onFile(event.currentTarget)}
            />
          </label>
          <p role="status" className={cn("basis-full text-sm font-medium", !importNote && "sr-only")}>
            {importNote}
          </p>
        </div>

        <div className="grid gap-3 md:max-h-[42vh] md:overflow-y-auto" onPaste={onPaste}>
          {fields.map((field, index) => (
            <CreatorListRow
              key={field.id}
              index={index}
              onRemove={fields.length > 1 ? () => remove(index) : undefined}
            />
          ))}
        </div>

        <button
          type="button"
          className={cn(protoBtn({ variant: "soft" }), "mt-3 w-full")}
          onClick={() => append(EMPTY_CREATOR, { focusName: `creators.${fields.length}.name` })}
        >
          <Plus className="size-4" aria-hidden /> Add another creator
        </button>

        <div className="sticky bottom-0 mt-4 flex flex-wrap justify-end gap-3 bg-card py-3 md:static md:pb-0">
          <button type="button" className={protoBtn({ variant: "ghost" })} onClick={onCancel}>
            Cancel
          </button>
          <button type="submit" className={protoBtn()} disabled={saving}>
            {saving ? <Spin /> : null}
            {count > 1 ? `Add ${count} to my list` : "Add to my list"}
          </button>
        </div>
      </form>
    </FormProvider>
  )
}
