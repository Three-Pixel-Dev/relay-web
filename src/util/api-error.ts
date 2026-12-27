import axios from "axios"

function friendlyFallbackMessage(raw: string): string {
  const text = raw.trim()
  if (/402|billing|insufficient_quota|payment required/i.test(text)) {
    return "Your AI credit has run out. Top up your provider account, then press Retry."
  }
  if (/429|rate.?limit|quota|resource_exhausted|too many requests/i.test(text)) {
    return "Your AI provider is rate-limited right now. Wait a minute, then press Retry."
  }
  return text
}

export function apiError(error: unknown) {
  if (axios.isAxiosError(error) && error.response?.data) {
    const data = error.response.data as {
      message?: string
      code?: string | number
      service?: string
      meta?: { code?: string | number; service?: string }
    }
    const rawCode = data.meta?.code ?? data.code
    return {
      message: friendlyFallbackMessage(data.message ?? error.message),
      code: rawCode != null ? String(rawCode) : undefined,
      service: data.service ?? data.meta?.service,
    }
  }
  if (error instanceof Error) {
    const withCode = error as Error & { code?: string | number; service?: string }
    return {
      message: friendlyFallbackMessage(error.message),
      code: withCode.code != null ? String(withCode.code) : undefined,
      service: withCode.service,
    }
  }
  return { message: "Something went wrong." }
}
