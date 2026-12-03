import { MaterialUpdateId } from '@inzpro/domain/modules/material-updates/material-update'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { seo } from '~platform/config/app'
import { MaterialUpdatePage } from '~platform/features/materialUpdates/MaterialUpdatePage'

export const Route = createFileRoute(
  '/(app)/_authenticated/_onboarded/aktualizacje/$materialUpdateId',
)({
  params: {
    parse: params => ({
      materialUpdateId: Schema.decodeSync(MaterialUpdateId)(params.materialUpdateId),
    }),
  },
  staticData: { backLabel: 'Zmiany w materiale' },
  component: MaterialUpdatePage,
  head: () => ({ meta: seo({ title: 'Zmiany w materiale' }) }),
})
