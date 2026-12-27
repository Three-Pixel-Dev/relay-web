import { XIcon } from "lucide-react"

import { sourceChipLabel } from "@/util/source"

import type { SourceItem } from "@/shared/types/relay"

interface SourceChipsProps {
  sources: SourceItem[]
  onRemove?: (id: string) => void
}

export function SourceChips({ sources, onRemove }: SourceChipsProps) {
  return (
    <div className="flex min-w-0 flex-wrap gap-2">
      {sources.map((source) => {
        const statusNote =
          source.status === "failed"
            ? " (failed)"
            : source.status === "skipped"
              ? " (skipped)"
              : ""
        const tooltip = [
          source.name,
          source.status ? `Status: ${source.status}` : "",
          source.error ?? "",
        ]
          .filter(Boolean)
          .join("\n")

        return (
          <span
            className="flex w-full min-w-0 max-w-full items-start gap-2 rounded-xl border border-border-strong bg-muted py-1.5 pr-2.5 pl-1.5 text-[12.5px] sm:w-auto sm:items-center sm:rounded-full"
            key={source.id}
            title={tooltip}
          >
            <b className="mt-0.5 shrink-0 rounded-full bg-lilac/15 px-1.5 py-0.5 text-[10.5px] font-bold text-lilac sm:mt-0">
              {sourceChipLabel(source.kind, source.name)}
            </b>
            <span className="min-w-0 flex-1 wrap-break-word [overflow-wrap:anywhere]">
              {source.name}
              {statusNote}
            </span>
            {onRemove ? (
              <button
                type="button"
                className="grid shrink-0 place-items-center rounded-full p-0.5 text-muted-foreground hover:text-destructive max-md:min-h-8 max-md:min-w-8 max-md:p-2"
                aria-label="Remove"
                onClick={() => onRemove(source.id)}
              >
                <XIcon className="size-3" />
              </button>
            ) : null}
          </span>
        )
      })}
    </div>
  )
}
