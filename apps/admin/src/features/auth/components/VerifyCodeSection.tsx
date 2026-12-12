import { getAuthErrorMessage } from '@inzpro/auth-client/error'
import { Button } from '@inzpro/ui/components/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@inzpro/ui/components/card'
import { toast } from '@inzpro/ui/components/toast'
import { m } from '~admin/paraglide/messages.js'
import { getLocale } from '~admin/paraglide/runtime.js'

import { useSendCodeMutation } from '../hooks/useSendCodeMutation'
import { verifyCodeRouteApi } from '../utils'
import { VerifyCodeForm } from './VerifyCodeForm'

export const VerifyCodeSection = () => {
  const { email } = verifyCodeRouteApi.useSearch()
  const sendCodeMutation = useSendCodeMutation()

  const sendAgain = () =>
    toast.promise(sendCodeMutation.mutateAsync(email), {
      loading: { title: m['signIn.sendingCode']() },
      success: { title: m['signIn.codeSent']() },
      error: (error: Error) => ({ title: getAuthErrorMessage(error, getLocale()) }),
    })

  return (
    <section className="layout-section flex-1 items-center justify-center">
      <Card className="w-full max-w-xl">
        <CardHeader className="items-center text-center text-balance">
          <CardTitle>
            <h1>{m['verifyCode.title']()}</h1>
          </CardTitle>
          <CardDescription className="break-all">
            {m['verifyCode.description']({ email })}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <VerifyCodeForm />
        </CardContent>
        <CardFooter className="flex-col gap-1 text-center">
          <p className="text-muted-foreground text-sm">{m['verifyCode.notReceived']()}</p>
          <Button
            variant="link"
            onClick={sendAgain}
            disabled={sendCodeMutation.isPending}
          >
            {m['verifyCode.resend']()}
          </Button>
        </CardFooter>
      </Card>
    </section>
  )
}
