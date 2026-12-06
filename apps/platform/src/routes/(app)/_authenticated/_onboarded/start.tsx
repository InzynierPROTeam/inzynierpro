import { oralExamAccess, writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import {
  latestOralSessionQueryOptions,
  oralDailyPlanQueryOptions,
} from '@inzpro/queries/modules/oral-study/queries'
import { examFeedbackQueryOptions } from '@inzpro/queries/modules/submissions/queries'
import {
  dailyPlanQueryOptions,
  latestSessionQueryOptions,
} from '@inzpro/queries/modules/written-study/queries'
import { hasExamAccess } from '@inzpro/utils/exam-access'
import { createFileRoute } from '@tanstack/react-router'
import { constVoid } from 'effect/Function'
import { seo } from '~platform/config/app'
import { StartPage } from '~platform/features/start/StartPage'
import { apiHttpClient } from '~platform/lib/api-client'

export const Route = createFileRoute('/(app)/_authenticated/_onboarded/start')({
  loader: ({ context: { queryClient, session, selectedPath } }) => {
    const params = { qualificationPathId: selectedPath.id }

    void queryClient
      .query(examFeedbackQueryOptions(apiHttpClient, session.user.id, { params }))
      .catch(constVoid)

    if (hasExamAccess(selectedPath.accessScope, writtenExamAccess)) {
      void Promise.all([
        queryClient.query(dailyPlanQueryOptions(apiHttpClient, session.user.id, { params })),
        queryClient.query(
          latestSessionQueryOptions(apiHttpClient, session.user.id, { params, query: {} }),
        ),
      ]).catch(constVoid)
    }

    if (hasExamAccess(selectedPath.accessScope, oralExamAccess)) {
      void Promise.all([
        queryClient.query(oralDailyPlanQueryOptions(apiHttpClient, session.user.id, { params })),
        queryClient.query(
          latestOralSessionQueryOptions(apiHttpClient, session.user.id, { params, query: {} }),
        ),
      ]).catch(constVoid)
    }
  },
  staticData: { backLabel: 'Start' },
  component: StartPage,
  head: () => ({
    meta: seo({ title: 'Start' }),
  }),
})
