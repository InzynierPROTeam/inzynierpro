import { Toaster } from '@inzpro/ui/components/toast'
import { ThemeProvider } from '@inzpro/ui/providers/theme-provider'
import type { QueryClient } from '@tanstack/react-query'
import { HeadContent, Outlet, Scripts, createRootRouteWithContext } from '@tanstack/react-router'
import { useEffect } from 'react'
import sprite from '~admin/assets/icons/sprite.svg?url'
import { DefaultLoadingFallback } from '~admin/components/SuspenseQueryBoundary'
import { seo } from '~admin/config/app'
import { m } from '~admin/paraglide/messages.js'
import { getLocale } from '~admin/paraglide/runtime.js'

import appCss from '~admin/styles/app.css?url'

type RootDocumentProps = { children: React.ReactNode }

const RootDocument = ({ children }: RootDocumentProps) => {
  useEffect(() => {
    document.documentElement.lang = getLocale()
  }, [])

  return (
    <html
      lang={getLocale()}
      suppressHydrationWarning
    >
      <head>
        <HeadContent />
      </head>
      <body className="font-main bg-background text-foreground flex min-h-dvh w-full flex-col antialiased">
        <ThemeProvider>
          {children}
          <Toaster closeLabel={m['common.closeMessage']()} />
        </ThemeProvider>
        <Scripts />
      </body>
    </html>
  )
}

type Context = {
  queryClient: QueryClient
}

export const Route = createRootRouteWithContext<Context>()({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      ...seo(),
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      { rel: 'preload', as: 'image', href: sprite, type: 'image/svg+xml' },
      { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' },
      { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32x32.png' },
      { rel: 'icon', type: 'image/png', sizes: '16x16', href: '/favicon-16x16.png' },
      { rel: 'manifest', href: '/site.webmanifest' },
      { rel: 'icon', href: '/favicon.ico' },
    ],
  }),
  shellComponent: RootDocument,
  pendingComponent: DefaultLoadingFallback,
  component: Outlet,
})
