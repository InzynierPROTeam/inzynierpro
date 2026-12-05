import {
  learningXpQueryOptions,
  xpHistoryInfiniteQueryOptions,
} from '@inzpro/queries/modules/learning-xp/queries'
import { createFileRoute } from '@tanstack/react-router'
import { constVoid } from 'effect/Function'
import { seo } from '~platform/config/app'
import { ProfileBadgesPage } from '~platform/features/profile/ProfileBadgesPage'
import { apiHttpClient } from '~platform/lib/api-client'

export const Route = createFileRoute('/(app)/_authenticated/profil/odznaki')({
  loader: ({ context: { queryClient, session } }) => {
    void Promise.all([
      queryClient.query(learningXpQueryOptions(apiHttpClient, session.user.id)),
      queryClient.infiniteQuery(
        xpHistoryInfiniteQueryOptions(apiHttpClient, session.user.id, { query: {} }),
      ),
    ]).catch(constVoid)
  },
  staticData: { backLabel: 'Odznaki i cegiełki' },
  component: ProfileBadgesPage,
  head: () => ({
    meta: seo({ title: 'Odznaki i cegiełki' }),
  }),
})
