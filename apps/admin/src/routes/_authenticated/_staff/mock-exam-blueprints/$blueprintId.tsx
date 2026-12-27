import { ExamBlueprintId } from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import {
  getExamBlueprintOptionsQueryOptions,
  getManagedExamBlueprintQueryOptions,
} from '@inzpro/queries/modules/admin-exam-blueprints/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { BlueprintPage } from '~admin/features/mockExamBlueprints/BlueprintPage'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/mock-exam-blueprints/$blueprintId')({
  params: {
    parse: params => ({ blueprintId: Schema.decodeSync(ExamBlueprintId)(params.blueprintId) }),
  },
  loader: ({ context: { queryClient, session }, params }) => {
    void queryClient
      .query(getManagedExamBlueprintQueryOptions(apiHttpClient, session.user.id, { params }))
      .catch(constVoid)
    void queryClient
      .query(getExamBlueprintOptionsQueryOptions(apiHttpClient, session.user.id))
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['mockExamBlueprints.title']() }) }),
  staticData: { backLabel: m['mockExamBlueprints.title'] },
  component: BlueprintPage,
})
