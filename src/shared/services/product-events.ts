import { env } from "@/app/config/env"
import type { Product, StepStatus } from "@/shared/types/relay"

export interface ProductProgressEvent {
  progress: string[]
  stepStatus: StepStatus
}

export interface ProductEventsHandlers {
  onSnapshot?: (product: Product) => void
  onProgress?: (payload: ProductProgressEvent) => void
  onProduct?: (product: Product) => void
  onError?: (error: { message: string }) => void
}

export function subscribeProductEvents(
  id: string,
  handlers: ProductEventsHandlers
): () => void {
  let closed = false
  let timer: ReturnType<typeof setTimeout> | undefined
  let currentController: AbortController | undefined
  let delayIndex = 0
  const delays = [2000, 4000, 8000, 15000]

  const scheduleReconnect = () => {
    if (closed) return
    const delay = delays[Math.min(delayIndex, delays.length - 1)]
    delayIndex += 1
    timer = setTimeout(() => {
      timer = undefined
      void connect()
    }, delay)
  }

  const connect = async () => {
    if (closed) return
    const controller = new AbortController()
    currentController = controller
    const base = (env.apiBaseUrl || "/api").replace(/\/$/, "")
    const token = localStorage.getItem("relay-access-token")
    let terminal = false

    try {
      const response = await fetch(`${base}/products/${encodeURIComponent(id)}/events`, {
        method: "GET",
        headers: {
          Accept: "text/event-stream",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        signal: controller.signal,
      })

      if (response.status === 401 || response.status === 403 || response.status === 404) {
        handlers.onError?.({
          message: `SSE stream failed with status ${response.status}`,
        })
        return
      }

      if (!response.ok || !response.body) {
        scheduleReconnect()
        return
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ""

      while (!closed && !controller.signal.aborted) {
        const { value, done } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, "\n")

        let boundary = buffer.indexOf("\n\n")
        while (boundary !== -1) {
          const rawFrame = buffer.slice(0, boundary)
          buffer = buffer.slice(boundary + 2)
          boundary = buffer.indexOf("\n\n")

          // A frame arrived, so the next drop starts the backoff from 2 s again.
          delayIndex = 0
          if (dispatchFrame(rawFrame, handlers)) {
            terminal = true
            break
          }
        }
        if (terminal) break
      }
      if (!closed && !terminal) {
        scheduleReconnect()
      }
    } catch {
      if (closed || controller.signal.aborted) return
      scheduleReconnect()
    } finally {
      controller.abort()
      if (currentController === controller) {
        currentController = undefined
      }
    }
  }

  void connect()

  return () => {
    closed = true
    if (timer !== undefined) {
      clearTimeout(timer)
      timer = undefined
    }
    currentController?.abort()
  }
}

function isStillRunning(product: Product): boolean {
  return product.stage === "build" && product.steps[product.cur]?.status === "running"
}

function dispatchFrame(rawFrame: string, handlers: ProductEventsHandlers): boolean {
  const lines = rawFrame.split("\n")
  let eventName = "message"
  const dataLines: string[] = []

  for (const line of lines) {
    if (!line || line.startsWith(":")) continue
    if (line.startsWith("event:")) {
      eventName = line.slice("event:".length).trim()
    } else if (line.startsWith("data:")) {
      dataLines.push(line.slice("data:".length).trim())
    }
  }

  if (dataLines.length === 0) return false
  const rawData = dataLines.join("\n")

  try {
    const parsed = JSON.parse(rawData)
    if (eventName === "snapshot") {
      handlers.onSnapshot?.(parsed as Product)
      return !isStillRunning(parsed as Product)
    }
    if (eventName === "progress") {
      handlers.onProgress?.(parsed as ProductProgressEvent)
      return false
    }
    if (eventName === "product") {
      const next = parsed as Product
      handlers.onProduct?.(next)
      return !isStillRunning(next)
    }
    if (eventName === "error") {
      handlers.onError?.(parsed as { message: string })
      return true
    }
  } catch {
    // Ignore malformed JSON frames
  }
  return false
}

