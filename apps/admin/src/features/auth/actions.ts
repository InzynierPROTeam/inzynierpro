import { authClient } from '~admin/lib/auth-client'

export const sendSignInCode = (email: string) =>
  authClient.emailOtp.sendVerificationOtp({ email, type: 'sign-in' })

type SignInWithCodeRequest = {
  email: string
  otp: string
}

export const signInWithCode = (request: SignInWithCodeRequest) =>
  authClient.signIn.emailOtp(request)

type SignInWithGoogleRequest = {
  callbackURL: string
  errorCallbackURL: string
}

export const signInWithGoogle = (request: SignInWithGoogleRequest) =>
  authClient.signIn.social({ ...request, provider: 'google' })

export const signOut = () => authClient.signOut()
