import { notificationsInfiniteQueryOptions } from '@inzpro/queries/modules/notifications/queries'
import { createFileRoute } from '@tanstack/react-router'
import { constVoid } from 'effect/Function'
import { seo } from '~platform/config/app'
import { NotificationsPage } from '~platform/features/notifications/NotificationsPage'
import { apiHttpClient } from '~platform/lib/api-client'

export const Route = createFileRoute('/(app)/_authenticated/powiadomienia')({
  loader: ({ context: { queryClient, session } }) => {
    void queryClient
      .infiniteQuery(
        notificationsInfiniteQueryOptions(apiHttpClient, session.user.id, { query: {} }),
      )
      .catch(constVoid)
  },
  staticData: { backLabel: 'Powiadomienia' },
  component: NotificationsPage,
  head: () => ({
    meta: seo({ title: 'Powiadomienia' }),
  }),
})
