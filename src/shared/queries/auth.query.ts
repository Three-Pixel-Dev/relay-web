import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import * as authService from "@/shared/services/auth.service"
import { persistAuthTokens, useSessionStore } from "@/shared/stores/session.store"

export const authKeys = {
  me: ["auth", "me"] as const,
}

export function useMeQuery(enabled = true) {
  const accessToken = useSessionStore((s) => s.accessToken)
  const setUser = useSessionStore((s) => s.setUser)

  return useQuery({
    queryKey: authKeys.me,
    queryFn: async () => {
      const me = await authService.fetchMe()
      setUser(me)
      return me
    },
    enabled: enabled && Boolean(accessToken),
    retry: false,
  })
}

export function useRequestSignupOtpMutation() {
  return useMutation({
    mutationFn: (email: string) => authService.requestSignupOtp(email),
  })
}

export function useVerifySignupOtpMutation() {
  return useMutation({
    mutationFn: (input: { email: string; otp: string }) => authService.verifySignupOtp(input),
  })
}

export function useSignupMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: authService.signup,
    onSuccess: (tokens) => {
      // Nothing from the previous session may survive.
      queryClient.removeQueries()
      persistAuthTokens(tokens.accessToken, tokens.refreshToken)
    },
  })
}

export function useLoginMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: authService.login,
    onSuccess: (tokens) => {
      // Nothing from the previous session may survive.
      queryClient.removeQueries()
      persistAuthTokens(tokens.accessToken, tokens.refreshToken)
    },
  })
}

export function useGoogleLoginMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (idToken: string) => authService.loginWithGoogle(idToken),
    onSuccess: (tokens) => {
      // Nothing from the previous session may survive.
      queryClient.removeQueries()
      persistAuthTokens(tokens.accessToken, tokens.refreshToken)
    },
  })
}

export function useUpdateProfileMutation() {
  const queryClient = useQueryClient()
  const setUser = useSessionStore((s) => s.setUser)
  return useMutation({
    mutationFn: (name: string) => authService.updateProfile(name),
    onSuccess: (me) => {
      setUser(me)
      void queryClient.invalidateQueries({ queryKey: authKeys.me })
    },
  })
}

export function useSetPasswordMutation() {
  const queryClient = useQueryClient()
  const setUser = useSessionStore((s) => s.setUser)
  return useMutation({
    mutationFn: authService.setPassword,
    onSuccess: (me) => {
      setUser(me)
      void queryClient.invalidateQueries({ queryKey: authKeys.me })
    },
  })
}

export function useForgotPasswordMutation() {
  return useMutation({
    mutationFn: (email: string) => authService.forgotPassword(email),
  })
}

export function useResetPasswordMutation() {
  return useMutation({
    mutationFn: authService.resetPassword,
  })
}

export function useLogoutMutation() {
  const clear = useSessionStore((s) => s.clear)
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      try {
        await authService.logout()
      } catch {
        // Clear local session even if the API call fails.
      }
    },
    onSuccess: () => {
      clear()
      queryClient.clear()
    },
  })
}
