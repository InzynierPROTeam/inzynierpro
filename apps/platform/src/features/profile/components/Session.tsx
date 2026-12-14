import type { LoginSession } from '@inzpro/api-contracts/modules/identity/responses'
import { identityKeys } from '@inzpro/queries/modules/identity/keys'
import { Badge } from '@inzpro/ui/components/badge'
import { Button } from '@inzpro/ui/components/button'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from '@inzpro/ui/components/item'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { toast } from '@inzpro/ui/components/toast'
import { formatDateTime } from '@inzpro/utils/date'
import { joinWithDivider } from '@inzpro/utils/string'
import { useMutation } from '@tanstack/react-query'
import { Laptop, Smartphone } from 'lucide-react'
import { UAParser } from 'ua-parser-js'
import { authenticatedRouteApi } from '~platform/features/auth/utils'
import { authClient } from '~platform/lib/auth-client'

const handheldDevices: ReadonlyArray<string | undefined> = ['mobile', 'tablet']

type SessionProps = { session: LoginSession }

export const Session = ({ session }: SessionProps) => {
  const {
    session: { sessionId },
  } = authenticatedRouteApi.useRouteContext()

  const userAgent = session.userAgent ?? ''
  const { browser, device, os } = UAParser(userAgent)
  const isAndroidApp = /\b(?:okhttp|Dalvik)\//i.test(userAgent)
  const isIosApp = /\bCFNetwork\//i.test(userAgent)
  const isNativeApp = isAndroidApp || isIosApp
  const system = os.name ?? (isAndroidApp ? 'Android' : undefined)
  const client = browser.name ?? (isNativeApp ? 'Aplikacja mobilna' : undefined)
  const name = joinWithDivider([device.model, client, system], ', ') || 'Nieznane urządzenie'
  const signedInAt = formatDateTime(session.createdAt, { dateStyle: 'medium', timeStyle: 'medium' })

  return (
    <Item
      render={<li />}
      variant="background-soft"
    >
      <ItemMedia>
        <IconWrapper variant="muted">
          {isNativeApp || handheldDevices.includes(device.type) ? <Smartphone /> : <Laptop />}
        </IconWrapper>
      </ItemMedia>
      <ItemContent>
        <ItemTitle className="line-clamp-none">{name}</ItemTitle>
        <ItemDescription>Zalogowano: {signedInAt}</ItemDescription>
      </ItemContent>
      <ItemActions>
        {session.id === sessionId ? (
          <Badge variant="outline-primary">To urządzenie</Badge>
        ) : (
          <RevokeSessionButton
            token={session.token}
            deviceLabel={`${name}, zalogowano ${signedInAt}`}
          />
        )}
      </ItemActions>
    </Item>
  )
}

type RevokeSessionButtonProps = {
  token: LoginSession['token']
  deviceLabel: string
}

const RevokeSessionButton = ({ token, deviceLabel }: RevokeSessionButtonProps) => {
  const {
    session: { user },
  } = authenticatedRouteApi.useRouteContext()

  const mutation = useMutation({
    mutationFn: async () => {
      const { status } = await authClient.revokeSession({ token, fetchOptions: { throw: true } })

      if (!status) {
        throw new Error('Better Auth could not revoke the login session')
      }
    },
    onSuccess: (_, __, ___, context) =>
      context.client.invalidateQueries({ queryKey: identityKeys.loginSessions(user.id) }),
  })

  const revoke = () => {
    void toast
      .promise(mutation.mutateAsync(), {
        loading: 'Wylogowywanie urządzenia…',
        success: 'Urządzenie zostało wylogowane.',
        error: 'Nie udało się wylogować urządzenia. Spróbuj ponownie.',
      })
      .catch(() => undefined)
  }

  return (
    <Button
      variant="outline"
      size="sm"
      aria-label={`Wyloguj urządzenie: ${deviceLabel}`}
      disabled={mutation.isPending}
      onClick={revoke}
    >
      Wyloguj
    </Button>
  )
}

export const SessionSkeleton = () => (
  <Item
    render={<li />}
    variant="background-soft"
    aria-hidden
  >
    <ItemMedia>
      <IconWrapper variant="muted">
        <Laptop />
      </IconWrapper>
    </ItemMedia>
    <ItemContent>
      <TextSkeleton
        size="sm"
        leading="snug"
        className="w-32 max-w-full"
      />
      <TextSkeleton
        size="sm"
        className="w-40 max-w-full"
      />
    </ItemContent>
    <ItemActions>
      <Skeleton className="h-8 w-18" />
    </ItemActions>
  </Item>
)
