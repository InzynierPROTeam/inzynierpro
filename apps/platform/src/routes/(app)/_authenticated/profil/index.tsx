import { profileSettingsQueryOptions } from '@inzpro/queries/modules/profiles/queries'
import { streakQueryOptions } from '@inzpro/queries/modules/streak/queries'
import { createFileRoute } from '@tanstack/react-router'
import { constVoid } from 'effect/Function'
import { seo } from '~platform/config/app'
import { ProfilePage } from '~platform/features/profile/ProfilePage'
import { apiHttpClient } from '~platform/lib/api-client'

export const Route = createFileRoute('/(app)/_authenticated/profil/')({
  loader: ({ context: { queryClient, session } }) => {
    void Promise.all([
      queryClient.query(profileSettingsQueryOptions(apiHttpClient, session.user.id)),
      queryClient.query(streakQueryOptions(apiHttpClient, session.user.id)),
    ]).catch(constVoid)
  },
  staticData: { backLabel: 'Konto' },
  component: ProfilePage,
  head: () => ({
    meta: seo({ title: 'Profil' }),
  }),
})
