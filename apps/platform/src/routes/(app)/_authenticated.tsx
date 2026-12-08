import { PageLimit } from '@inzpro/domain/common/pagination'
import { maxUserQualificationPaths } from '@inzpro/domain/modules/preparation/config'
import { currentSessionQueryOptions } from '@inzpro/queries/modules/identity/queries'
import { learningXpQueryOptions } from '@inzpro/queries/modules/learning-xp/queries'
import { unreadNotificationCountQueryOptions } from '@inzpro/queries/modules/notifications/queries'
import { pathsQueryOptions } from '@inzpro/queries/modules/preparation/queries'
import { streakQueryOptions } from '@inzpro/queries/modules/streak/queries'
import { canSsrWithCookies } from '@inzpro/react-utils/tanstack-start/cookies'
import { createFileRoute, redirect } from '@tanstack/react-router'
import { constVoid } from 'effect/Function'
import { selectedPathStore } from '~platform/features/examPaths/stores'
import { AppLayout } from '~platform/layout/app/AppLayout'
import { apiHttpClient } from '~platform/lib/api-client'

export const Route = createFileRoute('/(app)/_authenticated')({
  ssr: canSsrWithCookies,
  beforeLoad: async ({ location, context: { queryClient } }) => {
    const sessionOptions = currentSessionQueryOptions(apiHttpClient)
    const session = await queryClient.query(sessionOptions)

    if (session === null) {
      queryClient.clear()
      queryClient.setQueryData(sessionOptions.queryKey, null)
      throw redirect({ to: '/logowanie', search: { redirect: location.href }, replace: true })
    }

    return {
      session,
      selectedPathId: selectedPathStore.get(session.user.id),
    }
  },
  loader: ({ context: { queryClient, session, selectedPathId } }) => {
    void Promise.all([
      queryClient.query(streakQueryOptions(apiHttpClient, session.user.id)),
      queryClient.query(learningXpQueryOptions(apiHttpClient, session.user.id)),
      queryClient.query(unreadNotificationCountQueryOptions(apiHttpClient, session.user.id)),
      selectedPathId !== undefined &&
        queryClient.query(
          pathsQueryOptions(apiHttpClient, session.user.id, {
            query: { limit: PageLimit.make(maxUserQualificationPaths) },
          }),
        ),
    ]).catch(constVoid)
  },
  component: AppLayout,
})
