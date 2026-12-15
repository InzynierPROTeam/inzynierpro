import { getEliBuildQueryOptions } from '@inzpro/queries/modules/admin-sources/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { EliBuildPage } from '~admin/features/sources/EliBuildPage'
import { EliBuildSearch } from '~admin/features/sources/validation'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/sources/add-eli')({
  validateSearch: Schema.toStandardSchemaV1(EliBuildSearch),
  loaderDeps: ({ search: { buildId } }) => ({ buildId }),
  loader: ({ context: { queryClient, session }, deps: { buildId } }) => {
    if (buildId !== undefined) {
      void queryClient
        .query(getEliBuildQueryOptions(apiHttpClient, session.user.id, { params: { buildId } }))
        .catch(constVoid)
    }
  },
  head: () => ({ meta: seo({ title: m['sources.addEli']() }) }),
  staticData: { backLabel: m['sources.addEli'] },
  component: EliBuildPage,
})
