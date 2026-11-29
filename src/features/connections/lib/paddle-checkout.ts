import { initializePaddle, type Environments, type Paddle } from "@paddle/paddle-js"

let paddlePromise: Promise<Paddle | undefined> | null = null
let paddleToken = ""
let onCompletedHandler: ((transactionId: string) => void) | null = null
let activeTransactionId = ""

function environmentForToken(token: string): Environments {
  return token.trim().startsWith("test_") ? "sandbox" : "production"
}

function handlePaddleEvent(event: { name?: string } | undefined) {
  const name = event?.name ?? ""
  if (name !== "checkout.completed") return
  if (activeTransactionId && onCompletedHandler) {
    onCompletedHandler(activeTransactionId)
  }
}

/** Initialize (or reuse) Paddle.js with the server-returned client-side token. */
export async function getPaddle(clientToken: string): Promise<Paddle> {
  const token = clientToken.trim()
  if (!token) {
    throw new Error("Paddle client token is missing. Set PADDLE_CLIENT_TOKEN on the server.")
  }
  if (!paddlePromise || paddleToken !== token) {
    paddleToken = token
    paddlePromise = initializePaddle({
      token,
      environment: environmentForToken(token),
      eventCallback: handlePaddleEvent,
    })
  }
  const paddle = await paddlePromise
  if (!paddle) {
    throw new Error("Paddle.js failed to initialize.")
  }
  // Keep completion handler fresh without re-init.
  paddle.Update({ eventCallback: handlePaddleEvent })
  return paddle
}

/**
 * Open Paddle overlay for an existing transaction (txn_…).
 * Do not redirect to checkout.url alone — Connections must call Paddle.js to show pay UI.
 */
export async function openPaddleOverlay(opts: {
  clientToken: string
  transactionId: string
  onCompleted?: (transactionId: string) => void
}): Promise<void> {
  activeTransactionId = opts.transactionId
  onCompletedHandler = opts.onCompleted ?? null
  try {
    sessionStorage.setItem("relay-paddle-txn-id", opts.transactionId)
    sessionStorage.setItem("relay-paddle-client-token", opts.clientToken.trim())
  } catch {
    // ignore quota / private mode
  }
  const paddle = await getPaddle(opts.clientToken)
  paddle.Checkout.open({
    transactionId: opts.transactionId,
    settings: {
      displayMode: "overlay",
      theme: "light",
      successUrl: `${window.location.origin}/connections?paddle=success`,
    },
  })
}
