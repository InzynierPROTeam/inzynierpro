import { getManagedExamBlueprintsQueryOptions } from '@inzpro/queries/modules/admin-exam-blueprints/queries'
import { createFileRoute } from '@tanstack/react-router'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { BlueprintsPage } from '~admin/features/mockExamBlueprints/BlueprintsPage'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/mock-exam-blueprints/')({
  loader: ({ context: { queryClient, session } }) => {
    void queryClient
      .query(getManagedExamBlueprintsQueryOptions(apiHttpClient, session.user.id))
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['mockExamBlueprints.title']() }) }),
  staticData: { backLabel: m['mockExamBlueprints.title'] },
  component: BlueprintsPage,
})
