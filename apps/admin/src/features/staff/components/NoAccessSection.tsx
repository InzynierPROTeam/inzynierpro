import { identityKeys } from '@inzpro/queries/modules/identity/keys'
import { Button } from '@inzpro/ui/components/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@inzpro/ui/components/card'
import { useQueryClient } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { SignOutButton } from '~admin/features/auth/components/SignOutButton'
import { m } from '~admin/paraglide/messages.js'

import { noAccessRouteApi } from '../utils'

export const NoAccessSection = () => {
  const {
    session: { user },
  } = noAccessRouteApi.useRouteContext()

  const router = useRouter()
  const queryClient = useQueryClient()

  const checkAgain = async () => {
    await queryClient.invalidateQueries({ queryKey: identityKeys.session() })
    await router.navigate({ to: '/' })
  }

  return (
    <section className="layout-section flex-1 items-center justify-center">
      <Card className="w-full max-w-xl">
        <CardHeader className="items-center text-center text-balance">
          <CardTitle>
            <h1>{m['noAccess.title']()}</h1>
          </CardTitle>
          <CardDescription className="break-words">
            {m['noAccess.description']({ email: user.email })}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          <Button onClick={checkAgain}>{m['noAccess.checkAgain']()}</Button>
          <SignOutButton />
        </CardContent>
      </Card>
    </section>
  )
}
