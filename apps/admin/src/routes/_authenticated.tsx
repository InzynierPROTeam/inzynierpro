import { currentSessionQueryOptions } from '@inzpro/queries/modules/identity/queries'
import { createFileRoute, Outlet, redirect } from '@tanstack/react-router'
import { DefaultLoadingFallback } from '~admin/components/SuspenseQueryBoundary'
import { apiHttpClient } from '~admin/lib/api-client'

export const Route = createFileRoute('/_authenticated')({
  beforeLoad: async ({ location, context: { queryClient } }) => {
    const sessionOptions = currentSessionQueryOptions(apiHttpClient)
    const session = await queryClient.query(sessionOptions)

    if (session === null) {
      queryClient.clear()
      queryClient.setQueryData(sessionOptions.queryKey, null)
      throw redirect({ to: '/sign-in', search: { redirect: location.href }, replace: true })
    }

    return { session }
  },
  pendingComponent: DefaultLoadingFallback,
  component: Outlet,
})
