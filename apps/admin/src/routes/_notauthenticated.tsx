import { currentSessionQueryOptions } from '@inzpro/queries/modules/identity/queries'
import { createFileRoute, redirect } from '@tanstack/react-router'
import { DefaultLoadingFallback } from '~admin/components/SuspenseQueryBoundary'
import { FocusedLayout } from '~admin/layout/FocusedLayout'
import { apiHttpClient } from '~admin/lib/api-client'

export const Route = createFileRoute('/_notauthenticated')({
  beforeLoad: async ({ context: { queryClient } }) => {
    const session = await queryClient.query(currentSessionQueryOptions(apiHttpClient))

    if (session !== null) {
      throw redirect({ to: '/', replace: true })
    }
  },
  pendingComponent: DefaultLoadingFallback,
  component: FocusedLayout,
})
