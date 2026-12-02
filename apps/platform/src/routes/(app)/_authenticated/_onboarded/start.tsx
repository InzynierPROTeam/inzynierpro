import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import {
  checklistQueryOptions,
  processGuideQueryOptions,
} from '@inzpro/queries/modules/qualification-process/queries'
import { examFeedbackQueryOptions } from '@inzpro/queries/modules/submissions/queries'
import { latestSessionQueryOptions } from '@inzpro/queries/modules/written-study/queries'
import { hasExamAccess } from '@inzpro/utils/exam-access'
import { createFileRoute } from '@tanstack/react-router'
import { constVoid } from 'effect/Function'
import { seo } from '~platform/config/app'
import { StartPage } from '~platform/features/start/StartPage'
import { apiHttpClient } from '~platform/lib/api-client'

export const Route = createFileRoute('/(app)/_authenticated/_onboarded/start')({
  loader: ({ context: { queryClient, session, selectedPath } }) => {
    const req = { params: { qualificationPathId: selectedPath.id } }

    void queryClient
      .query(processGuideQueryOptions(apiHttpClient, session.user.id, req))
      .catch(constVoid)
    void queryClient
      .query(checklistQueryOptions(apiHttpClient, session.user.id, req))
      .catch(constVoid)
    void queryClient
      .query(examFeedbackQueryOptions(apiHttpClient, session.user.id, req))
      .catch(constVoid)

    if (hasExamAccess(selectedPath.accessScope, writtenExamAccess)) {
      void queryClient
        .query(
          latestSessionQueryOptions(apiHttpClient, session.user.id, {
            params: { qualificationPathId: selectedPath.id },
            query: {},
          }),
        )
        .catch(constVoid)
    }
  },
  staticData: { backLabel: 'Start' },
  component: StartPage,
  head: () => ({
    meta: seo({ title: 'Start' }),
  }),
})
