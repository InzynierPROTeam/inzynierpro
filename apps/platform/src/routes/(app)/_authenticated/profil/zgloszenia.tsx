import { mySubmissionsInfiniteQueryOptions } from '@inzpro/queries/modules/submissions/queries'
import { createFileRoute } from '@tanstack/react-router'
import { constVoid } from 'effect/Function'
import { seo } from '~platform/config/app'
import { ProfileSubmissionsPage } from '~platform/features/profile/ProfileSubmissionsPage'
import { apiHttpClient } from '~platform/lib/api-client'

export const Route = createFileRoute('/(app)/_authenticated/profil/zgloszenia')({
  loader: ({ context: { queryClient, session } }) => {
    void queryClient
      .infiniteQuery(
        mySubmissionsInfiniteQueryOptions(apiHttpClient, session.user.id, { query: {} }),
      )
      .catch(constVoid)
  },
  staticData: { backLabel: 'Moje zgłoszenia' },
  component: ProfileSubmissionsPage,
  head: () => ({
    meta: seo({ title: 'Moje zgłoszenia' }),
  }),
})
