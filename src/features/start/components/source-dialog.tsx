import { useRef, useState } from "react"
import { ShieldIcon } from "lucide-react"

import { SourceChips } from "@/components/common/source-chips"
import { fieldClass, labelClass, noteClass, protoBtn } from "@/lib/proto"
import { SOURCE_FILE_ACCEPT, isValidSourceLink, linkKind, linkName, uid } from "@/util/source"
import { useUiStore } from "@/shared/stores/ui.store"

import type { SourceItem } from "@/shared/types/relay"

interface SourceDialogProps {
  sources: SourceItem[]
  late?: boolean
  onChange?: (sources: SourceItem[]) => void
  onDone?: (sources: SourceItem[]) => void
}

export function openSourceDialog({ sources, late, onChange, onDone }: SourceDialogProps) {
  const latestRef: { current: SourceItem[] } = { current: sources }
  let finished = false
  function finish() {
    if (finished) return
    finished = true
    onDone?.(latestRef.current)
  }
  useUiStore.getState().openModal({
    title: "Add sources",
    onClose: finish,
    body: (
      <SourceDialogBody
        sources={sources}
        late={late}
        onChange={(next) => {
          latestRef.current = next
          onChange?.(next)
        }}
      />
    ),
    actions: (
      <button
        type="button"
        className={protoBtn()}
        onClick={() => {
          useUiStore.getState().closeModal()
          finish()
        }}
      >
        Done
      </button>
    ),
  })
}

function SourceDialogBody({
  sources: initialSources,
  late,
  onChange,
}: {
  sources: SourceItem[]
  late?: boolean
  onChange: (sources: SourceItem[]) => void
}) {
  const [sources, setSources] = useState<SourceItem[]>(initialSources)
  const linkInputRef = useRef<HTMLInputElement>(null)

  function add(items: SourceItem[]) {
    setSources((prev) => {
      const next = [...prev, ...items]
      onChange(next)
      return next
    })
  }

  function remove(id: string) {
    setSources((prev) => {
      const next = prev.filter((source) => source.id !== id)
      onChange(next)
      return next
    })
  }

  return (
    <>
      <p className="mb-3.5 text-[13px] leading-relaxed text-muted-foreground">
        RelayGuy reads these, indexes every passage, and writes the product from them. Each section
        shows which source it came from.{" "}
        {late
          ? "Sources added now are used for sections written or regenerated from here on."
          : ""}
      </p>
      <div className="grid min-w-0 gap-3.5">
        <div className="min-w-0">
          <label className={labelClass}>Upload documents, audio, or video</label>
          <input
            className={`${fieldClass} max-w-full min-w-0 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-secondary file:px-3 file:py-1.5 file:text-xs file:font-semibold`}
            type="file"
            multiple
            accept={SOURCE_FILE_ACCEPT}
            onChange={(event) => {
              const files = [...(event.target.files ?? [])]
              add(
                files.map((file) => ({
                  id: uid(),
                  kind: "file" as const,
                  name: file.name,
                  size: file.size,
                  file,
                }))
              )
              event.target.value = ""
            }}
          />
          <p className="mt-1.5 text-xs leading-relaxed wrap-break-word text-dim">
            PDF, Word, text, transcripts, audio, or video. Speech is transcribed when you proceed.
            Video also uses unique on-screen scenes.
          </p>
        </div>
        <div className="min-w-0">
          <label className={labelClass}>Or paste a link</label>
          <div className="flex min-w-0 flex-col gap-2.5 sm:flex-row sm:items-center">
            <input
              id="src-link"
              ref={linkInputRef}
              className={`${fieldClass} min-w-0`}
              placeholder="youtube.com/@channel, instagram.com/handle, or any page"
            />
            <button
              type="button"
              className={`${protoBtn({ variant: "soft" })} w-full shrink-0 sm:w-auto`}
              onClick={() => {
                const value = linkInputRef.current?.value.trim() ?? ""
                if (!value) return
                if (!isValidSourceLink(value)) {
                  useUiStore.getState().showToast("We couldn't read this link")
                  return
                }
                add([{ id: uid(), kind: linkKind(value), name: linkName(value), url: value }])
                if (linkInputRef.current) {
                  linkInputRef.current.value = ""
                }
              }}
            >
              Add
            </button>
          </div>
        </div>
        <div className="min-w-0">
          <label className={labelClass}>Added ({sources.length})</label>
          {sources.length ? (
            <SourceChips sources={sources} onRemove={remove} />
          ) : (
            <span className="text-[13px] text-dim">Nothing yet.</span>
          )}
        </div>
        <p className={noteClass}>
          <ShieldIcon className="size-4 shrink-0" />
          <span className="min-w-0 wrap-break-word">
            Your sources are private to your account and never used to train anything. YouTube
            captions are read regardless of video length; when captions are missing or short, audio
            transcription supports up to 60 minutes for single video links (and uploaded audio or
            video) and up to 30 minutes per video for channels (up to 30 videos checked). If a video
            is longer or can’t be read, upload a transcript or trimmed media file above. Instagram
            reads public bio text, public post-page captions (which may be partial metadata), and
            search snippet fallbacks; private accounts can’t be read and reels are not transcribed.
          </span>
        </p>
      </div>
    </>
  )
}
