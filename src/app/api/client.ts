import axios from "axios"

import { env } from "@/app/config/env"
import { useSessionStore } from "@/shared/stores/session.store"

export const apiClient = axios.create({
  baseURL: env.apiBaseUrl || "/api",
  headers: {
    "Content-Type": "application/json",
  },
})

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("relay-access-token")
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => {
    const payload = response.data
    if (
      payload &&
      typeof payload === "object" &&
      "success" in payload
    ) {
      const envelope = payload as {
        success: boolean
        message?: string
        code?: string | number
        data?: unknown
        meta?: { code?: string | number; service?: string }
      }
      if (!envelope.success) {
        const rawCode = envelope.meta?.code ?? envelope.code
        throw Object.assign(new Error(envelope.message || "Request failed"), {
          code: rawCode != null ? String(rawCode) : undefined,
          service: envelope.meta?.service,
        })
      }
      if ("data" in envelope) {
        response.data = envelope.data
      }
    }
    return response
  },
  (error) => {
    const url = error.config?.url ?? ""
    const isAuthEndpoint =
      url.startsWith("/auth/login") ||
      url.startsWith("/auth/google") ||
      url.startsWith("/auth/signup") ||
      url.startsWith("/auth/logout")
    if (error.response?.status === 401 && !isAuthEndpoint) {
      const currentToken = localStorage.getItem("relay-access-token")
      const headers = error.config?.headers
      const sentAuthorization =
        typeof headers?.get === "function"
          ? headers.get("Authorization")
          : headers?.Authorization
      // Only drop the session if the failed request used the token that is
      // still current, so a late 401 from an older token cannot clear a newer one.
      if (currentToken && sentAuthorization === `Bearer ${currentToken}`) {
        useSessionStore.getState().clear()
      }
    }
    return Promise.reject(error)
  },
)
