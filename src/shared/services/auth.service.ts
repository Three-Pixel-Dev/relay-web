import { apiClient } from "@/app/api/client"
import type { AuthTokens, MeUser } from "@/shared/types/api"

export async function requestSignupOtp(email: string) {
  const { data } = await apiClient.post<{ message: string }>("/auth/signup/request-otp", { email })
  return data
}

export async function verifySignupOtp(input: { email: string; otp: string }) {
  const { data } = await apiClient.post<{ message: string }>("/auth/signup/verify-otp", input)
  return data
}

export async function signup(input: {
  email: string
  otp: string
  password: string
  name: string
}) {
  const { data } = await apiClient.post<AuthTokens>("/auth/signup", input)
  return data
}

export async function login(input: { email: string; password: string }) {
  const { data } = await apiClient.post<AuthTokens>("/auth/login", input)
  return data
}

export async function loginWithGoogle(idToken: string) {
  const { data } = await apiClient.post<AuthTokens>("/auth/google", { idToken })
  return data
}

export async function refreshToken(refreshTokenValue: string) {
  const { data } = await apiClient.post<AuthTokens>("/auth/refresh-token", {
    refreshToken: refreshTokenValue,
  })
  return data
}

export async function fetchMe() {
  const { data } = await apiClient.get<MeUser>("/auth/me")
  return data
}

export async function updateProfile(name: string) {
  const { data } = await apiClient.put<MeUser>("/auth/profile", { name })
  return data
}

export async function setPassword(input: { currentPassword?: string; newPassword: string }) {
  const { data } = await apiClient.put<MeUser>("/auth/password", input)
  return data
}

export async function forgotPassword(email: string) {
  const { data } = await apiClient.post<{ message: string }>("/auth/forgot-password", { email })
  return data
}

export async function resetPassword(input: { token: string; newPassword: string }) {
  const { data } = await apiClient.post<{ message: string }>("/auth/reset-password", input)
  return data
}

export async function logout() {
  const { data } = await apiClient.post<{ message: string }>("/auth/logout")
  return data
}
