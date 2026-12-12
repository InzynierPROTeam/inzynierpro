import { trackBackNavigation } from '@inzpro/react-utils/back-navigation'
import { QUERY_CACHE_TIME } from '@inzpro/react-utils/react-query/shared'
import { DefaultCatchBoundary } from '@inzpro/ui/components/default-catch-boundary'
import { NotFoundPage } from '@inzpro/ui/components/not-found-page'
import { QueryClientProvider } from '@tanstack/react-query'
import { createRouter, type ErrorComponentProps } from '@tanstack/react-router'
import { DefaultLoadingFallback } from '~admin/components/SuspenseQueryBoundary'
import { getQueryClient } from '~admin/lib/react-query'
import { m } from '~admin/paraglide/messages.js'
import { deLocalizeUrl, localizeHref, localizeUrl } from '~admin/paraglide/runtime.js'
import { restoreChosenLocale } from '~admin/utils/locale'

import { routeTree } from './routeTree.gen'

const RouteError = ({ reset }: ErrorComponentProps) => (
  <DefaultCatchBoundary
    title={m['errors.title']()}
    description={m['errors.description']()}
    goBackText={m['common.goBack']()}
    tryAgainText={m['common.tryAgain']()}
    reset={reset}
  />
)

const RouteNotFound = () => (
  <NotFoundPage
    homeHref={localizeHref('/')}
    title={m['errors.notFoundTitle']()}
    description={m['errors.notFoundDescription']()}
    goBack={m['common.goBack']()}
    goHome={m['common.goHome']()}
  />
)

export function getRouter() {
  if (typeof window !== 'undefined') {
    restoreChosenLocale()
  }

  const queryClient = getQueryClient()

  const router = createRouter({
    routeTree,
    context: { queryClient },
    rewrite: {
      input: ({ url }) => deLocalizeUrl(url),
      output: ({ url }) => localizeUrl(url),
    },
    scrollRestoration: true,
    defaultErrorComponent: RouteError,
    defaultNotFoundComponent: RouteNotFound,
    defaultPendingComponent: DefaultLoadingFallback,
    defaultGcTime: QUERY_CACHE_TIME,
    Wrap: ({ children }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    ),
  })

  if (!router.isServer) {
    trackBackNavigation(router.history)
  }

  return router
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
