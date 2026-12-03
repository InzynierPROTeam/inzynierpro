import { currentSessionQueryOptions } from '@inzpro/queries/modules/identity/queries'
import { canSsrWithCookies } from '@inzpro/react-utils/tanstack-start/cookies'
import { createFileRoute, redirect } from '@tanstack/react-router'
import { selectedPathStore } from '~platform/features/examPaths/utils'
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
  component: AppLayout,
})
