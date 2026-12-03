import { currentSessionQueryOptions } from '@inzpro/queries/modules/identity/queries'
import { createFileRoute, redirect } from '@tanstack/react-router'
import { apiHttpClient } from '~platform/lib/api-client'

export const Route = createFileRoute('/(public)/_layout/_notauthenticated')({
  beforeLoad: async ({ context: { queryClient } }) => {
    const session = await queryClient.query(currentSessionQueryOptions(apiHttpClient))

    if (session !== null) {
      throw redirect({
        replace: true,
        to: '/start',
      })
    }

    return {
      session,
    }
  },
})
