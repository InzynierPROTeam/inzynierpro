import { getManagedExamBlueprintsQueryOptions } from '@inzpro/queries/modules/admin-exam-blueprints/queries'
import { createFileRoute } from '@tanstack/react-router'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { NewBlueprintPage } from '~admin/features/mockExamBlueprints/NewBlueprintPage'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/mock-exam-blueprints/add')({
  loader: ({ context: { queryClient, session } }) => {
    void queryClient
      .query(getManagedExamBlueprintsQueryOptions(apiHttpClient, session.user.id))
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['mockExamBlueprints.add']() }) }),
  staticData: { backLabel: m['mockExamBlueprints.add'] },
  component: NewBlueprintPage,
})
