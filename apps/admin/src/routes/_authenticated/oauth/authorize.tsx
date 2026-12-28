import { createFileRoute, redirect } from '@tanstack/react-router'
import { authorizationUrl } from '~admin/features/oauth/utils'
import { env } from '~admin/lib/env'

export const Route = createFileRoute('/_authenticated/oauth/authorize')({
  beforeLoad: () => {
    throw redirect({
      href: authorizationUrl(env.VITE_API_URL, window.location.search).href,
      reloadDocument: true,
      replace: true,
    })
  },
})
