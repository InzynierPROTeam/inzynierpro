import { getEditionSectionsQueryOptions } from '@inzpro/queries/modules/admin-sources/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { NewUnitPage } from '~admin/features/sources/NewUnitPage'
import { NewUnitSearch } from '~admin/features/sources/validation'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute(
  '/_authenticated/_staff/sources/editions/$editionId/units/add',
)({
  validateSearch: Schema.toStandardSchemaV1(NewUnitSearch),
  loader: ({ context: { queryClient, session }, params }) => {
    void queryClient
      .query(getEditionSectionsQueryOptions(apiHttpClient, session.user.id, { params }))
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['sources.addUnit']() }) }),
  component: NewUnitPage,
})
