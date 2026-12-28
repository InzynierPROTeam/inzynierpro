import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@inzpro/ui/components/card'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { constFalse } from 'effect/Function'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { m } from '~admin/paraglide/messages.js'

import { oauthClientQueryOptions } from '../lib/client-query-options'
import { consentRouteApi, redirectTarget } from '../utils'
import { ConsentAnswer } from './ConsentAnswer'

export const ConsentSection = () => {
  const { client_id: clientId, redirect_uri: redirectUri } = consentRouteApi.useSearch()

  const {
    session: { user },
  } = consentRouteApi.useRouteContext()

  return (
    <section className="layout-section flex-1 items-center justify-center">
      <Card className="w-full max-w-xl">
        <SuspenseQueryWrapper fallback={<Skeleton className="mx-6 h-48" />}>
          <SuspenseQuery
            options={oauthClientQueryOptions(clientId)}
            isDataEmpty={constFalse}
          >
            {data => (
              <>
                <CardHeader className="items-center text-center text-balance">
                  <CardTitle>
                    <h1 className="wrap-anywhere">
                      {m['oauthConsent.title']({
                        name: data.client_name ?? m['connectedApps.unnamed'](),
                      })}
                    </h1>
                  </CardTitle>
                  <CardDescription className="break-words">
                    {m['oauthConsent.account']({ email: user.email })}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  <p>{m['oauthConsent.access']()}</p>
                  {redirectUri !== undefined && (
                    <p className="text-muted-foreground text-sm wrap-anywhere">
                      {m['oauthConsent.returnsTo']({ target: redirectTarget(redirectUri) })}
                    </p>
                  )}
                  <ConsentAnswer />
                </CardContent>
              </>
            )}
          </SuspenseQuery>
        </SuspenseQueryWrapper>
      </Card>
    </section>
  )
}
