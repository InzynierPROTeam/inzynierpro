import { SpecializationId } from '@inzpro/domain/modules/qualification-paths/specialization'
import { getPathCatalogueQueryOptions } from '@inzpro/queries/modules/admin-path-catalogue/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { SpecializationPage } from '~admin/features/pathCatalogue/SpecializationPage'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/specializations/$specializationId')({
  params: {
    parse: params => ({
      specializationId: Schema.decodeSync(SpecializationId)(params.specializationId),
    }),
  },
  loader: ({ context: { queryClient, session } }) => {
    void queryClient
      .query(getPathCatalogueQueryOptions(apiHttpClient, session.user.id))
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['pathCatalogue.specializations']() }) }),
  staticData: { backLabel: m['pathCatalogue.specializations'] },
  component: SpecializationPage,
})
