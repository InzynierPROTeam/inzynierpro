import { MaterialUpdateId } from '@inzpro/domain/modules/material-updates/material-update'
import { oralExamAccess, writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import {
  changedOralQuestionsInfiniteQueryOptions,
  changedWrittenQuestionsInfiniteQueryOptions,
} from '@inzpro/queries/modules/material-updates/queries'
import { hasExamAccess } from '@inzpro/utils/exam-access'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~platform/config/app'
import { MaterialUpdatePage } from '~platform/features/materialUpdates/MaterialUpdatePage'
import { apiHttpClient } from '~platform/lib/api-client'

export const Route = createFileRoute(
  '/(app)/_authenticated/_onboarded/aktualizacje/$materialUpdateId',
)({
  params: {
    parse: params => ({
      materialUpdateId: Schema.decodeSync(MaterialUpdateId)(params.materialUpdateId),
    }),
  },
  loader: ({ context: { queryClient, session, selectedPath }, params }) => {
    const req = {
      params: { qualificationPathId: selectedPath.id, materialUpdateId: params.materialUpdateId },
      query: {},
    }

    void Promise.all([
      hasExamAccess(selectedPath.accessScope, writtenExamAccess) &&
        queryClient.infiniteQuery(
          changedWrittenQuestionsInfiniteQueryOptions(apiHttpClient, session.user.id, req),
        ),
      hasExamAccess(selectedPath.accessScope, oralExamAccess) &&
        queryClient.infiniteQuery(
          changedOralQuestionsInfiniteQueryOptions(apiHttpClient, session.user.id, req),
        ),
    ]).catch(constVoid)
  },
  staticData: { backLabel: 'Zmiany w materiale' },
  component: MaterialUpdatePage,
  head: () => ({ meta: seo({ title: 'Zmiany w materiale' }) }),
})
