import { PlansPicker } from "@/components/common/plans-picker"
import { protoBtn } from "@/lib/proto"
import { useUiStore } from "@/shared/stores/ui.store"
import { apiError } from "@/util/api-error"

/**
 * Opens the "Choose a plan" popup for a SUB_REQUIRED failure.
 * Returns true when the popup was opened (caller should not also toast).
 * With no error, opens with the given title or the default.
 */
export function openPlanPicker(error?: unknown, title?: string): boolean {
  let resolvedTitle = title ?? "Choose a plan to continue"
  if (error !== undefined) {
    const parsed = apiError(error)
    if (parsed.code !== "SUB_REQUIRED") return false
    const message = parsed.message.trim()
    if (message) resolvedTitle = message.replace(/\.+$/, "")
  }
  const { openModal, closeModal } = useUiStore.getState()
  useUiStore.setState({ lastPlanPromptAt: Date.now() })
  openModal({
    title: resolvedTitle,
    body: <PlansPicker onPicked={closeModal} />,
    actions: (
      <button type="button" className={protoBtn({ variant: "ghost" })} onClick={closeModal}>
        Not now
      </button>
    ),
  })
  return true
}
