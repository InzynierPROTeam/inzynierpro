import { getOAuthErrorMessage } from '@inzpro/auth-client/error'
import { Button } from '@inzpro/ui/components/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@inzpro/ui/components/card'
import { Separator } from '@inzpro/ui/components/separator'
import { useNavigate } from '@tanstack/react-router'
import { LoaderCircle } from 'lucide-react'
import { Icon } from '~admin/components/Icon'
import { m } from '~admin/paraglide/messages.js'
import { getLocale } from '~admin/paraglide/runtime.js'
import { getLocalizedAppUrl, safeRedirectPath } from '~admin/utils/url'

import { useSendCodeMutation } from '../hooks/useSendCodeMutation'
import { useSignInWithGoogleMutation } from '../hooks/useSignInWithGoogleMutation'
import { signInRouteApi } from '../utils'
import { SignInForm } from './SignInForm'

export const SignInSection = () => {
  const { redirect, error } = signInRouteApi.useSearch()
  const navigate = useNavigate()
  const sendCodeMutation = useSendCodeMutation()
  const googleMutation = useSignInWithGoogleMutation()

  const disabled = sendCodeMutation.isPending || googleMutation.isPending

  const signInWithGoogle = () => {
    const errorCallbackUrl = getLocalizedAppUrl('/sign-in')
    errorCallbackUrl.searchParams.set('redirect', safeRedirectPath(redirect))

    googleMutation.mutate({
      callbackURL: getLocalizedAppUrl(safeRedirectPath(redirect)).href,
      errorCallbackURL: errorCallbackUrl.href,
    })
  }

  const sendCode = async (email: string) => {
    await sendCodeMutation.mutateAsync(email)
    await navigate({ to: '/verify-code', search: { email, redirect } })
  }

  return (
    <section className="layout-section flex-1 items-center justify-center">
      <Card className="w-full max-w-xl">
        <CardHeader className="items-center text-center text-balance">
          <CardTitle>
            <h1>{m['signIn.title']()}</h1>
          </CardTitle>
          <CardDescription>{m['signIn.description']()}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {error !== undefined && (
            <p
              role="alert"
              className="text-destructive text-sm"
            >
              {getOAuthErrorMessage(error, getLocale())}
            </p>
          )}
          <Button
            variant="outline"
            disabled={disabled}
            onClick={signInWithGoogle}
          >
            {googleMutation.isPending ? (
              <LoaderCircle className="animate-spin" />
            ) : (
              <Icon
                name="Google"
                aria-hidden="true"
                className="size-4"
              />
            )}
            {m['signIn.google']()}
          </Button>
          <div className="flex items-center gap-4">
            <Separator className="flex-1" />
            <span className="text-muted-foreground text-xs tracking-wider uppercase">
              {m['signIn.or']()}
            </span>
            <Separator className="flex-1" />
          </div>
          <SignInForm
            disabled={disabled}
            isSending={sendCodeMutation.isPending}
            onSubmit={sendCode}
          />
        </CardContent>
      </Card>
    </section>
  )
}
