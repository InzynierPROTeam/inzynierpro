import { PageLimit } from '@inzpro/domain/common/pagination'
import { maxUserQualificationPaths } from '@inzpro/domain/modules/preparation/config'
import { pathsQueryOptions } from '@inzpro/queries/modules/preparation/queries'
import { createFileRoute } from '@tanstack/react-router'
import { constVoid } from 'effect/Function'
import { seo } from '~platform/config/app'
import { ProfilePathsPage } from '~platform/features/profile/ProfilePathsPage'
import { apiHttpClient } from '~platform/lib/api-client'

export const Route = createFileRoute('/(app)/_authenticated/profil/sciezki')({
  loader: ({ context: { queryClient, session } }) => {
    void queryClient
      .query(
        pathsQueryOptions(apiHttpClient, session.user.id, {
          query: { limit: PageLimit.make(maxUserQualificationPaths) },
        }),
      )
      .catch(constVoid)
  },
  staticData: { backLabel: 'Twoje ścieżki nauki' },
  component: ProfilePathsPage,
  head: () => ({
    meta: seo({ title: 'Twoje ścieżki nauki' }),
  }),
})
