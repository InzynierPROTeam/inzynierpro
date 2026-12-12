import { QueryClient } from '@tanstack/react-query'
import { createRouter } from '@tanstack/react-router'
import { describe, expect, test } from 'vitest'
import { deLocalizeUrl, locales, localizeUrl } from '~admin/paraglide/runtime.js'
import { routeTree } from '~admin/routeTree.gen'

import { translatedPathnames } from './pathnames'

const origin = 'https://admin.invalid'

const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } })

const routePaths = Object.keys(router.routesByPath)

const sample = (path: string) => path.replace(/\$(\w+)/g, '$1-value')

describe('translated pathnames', () => {
  test('every route has a Polish and an English pathname', () => {
    expect(Object.keys(translatedPathnames).toSorted()).toEqual(routePaths.toSorted())
  })

  test.each(Object.entries(translatedPathnames))(
    'the localized addresses of %s lead back to it',
    (route, pathnames) => {
      for (const locale of locales) {
        const localized = localizeUrl(new URL(sample(route), origin), { locale })

        expect(localized.pathname).toBe(sample(pathnames[locale].replace(/:(\w+)/g, '$$$1')))
        expect(deLocalizeUrl(localized).pathname).toBe(sample(route))
      }
    },
  )

  test('Polish addresses carry no prefix and English ones start with /en', () => {
    for (const { pl, en } of Object.values(translatedPathnames)) {
      expect(pl).not.toMatch(/^\/en(\/|$)/)
      expect(en).toMatch(/^\/en(\/|$)/)
    }
  })
})
