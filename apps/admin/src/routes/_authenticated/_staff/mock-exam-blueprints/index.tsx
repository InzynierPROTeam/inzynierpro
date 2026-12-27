import {
  getExamBlueprintOptionsQueryOptions,
  getManagedExamBlueprintsQueryOptions,
} from '@inzpro/queries/modules/admin-exam-blueprints/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { BlueprintsPage } from '~admin/features/mockExamBlueprints/BlueprintsPage'
import { blueprintsPage } from '~admin/features/mockExamBlueprints/utils'
import { BlueprintsSearch } from '~admin/features/mockExamBlueprints/validation'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/mock-exam-blueprints/')({
  validateSearch: Schema.toStandardSchemaV1(BlueprintsSearch),
  loaderDeps: ({ search }) => search,
  loader: ({ context: { queryClient, session }, deps }) => {
    void queryClient
      .query(
        getManagedExamBlueprintsQueryOptions(apiHttpClient, session.user.id, {
          query: blueprintsPage(deps),
        }),
      )
      .catch(constVoid)
    void queryClient
      .query(getExamBlueprintOptionsQueryOptions(apiHttpClient, session.user.id))
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['mockExamBlueprints.title']() }) }),
  staticData: { backLabel: m['mockExamBlueprints.title'] },
  component: BlueprintsPage,
})
