import { loginSessionsInfiniteQueryOptions } from '@inzpro/queries/modules/identity/queries'
import { createFileRoute } from '@tanstack/react-router'
import { constVoid } from 'effect/Function'
import { seo } from '~platform/config/app'
import { ProfileSessionsPage } from '~platform/features/profile/ProfileSessionsPage'
import { apiHttpClient } from '~platform/lib/api-client'

export const Route = createFileRoute('/(app)/_authenticated/profil/sesje')({
  loader: ({ context: { queryClient, session } }) => {
    void queryClient
      .infiniteQuery(
        loginSessionsInfiniteQueryOptions(apiHttpClient, session.user.id, { query: {} }),
      )
      .catch(constVoid)
  },
  staticData: { backLabel: 'Aktywne sesje' },
  component: ProfileSessionsPage,
  head: () => ({
    meta: seo({ title: 'Aktywne sesje' }),
  }),
})
