import { learningXpQueryOptions } from '@inzpro/queries/modules/learning-xp/queries'
import { createFileRoute } from '@tanstack/react-router'
import { constVoid } from 'effect/Function'
import { seo } from '~platform/config/app'
import { ProfileBadgesPage } from '~platform/features/profile/ProfileBadgesPage'
import { apiHttpClient } from '~platform/lib/api-client'

export const Route = createFileRoute('/(app)/_authenticated/profil/odznaki')({
  loader: ({ context: { queryClient, session } }) => {
    void queryClient.query(learningXpQueryOptions(apiHttpClient, session.user.id)).catch(constVoid)
  },
  staticData: { backLabel: 'Twoje odznaki' },
  component: ProfileBadgesPage,
  head: () => ({
    meta: seo({ title: 'Twoje odznaki' }),
  }),
})
