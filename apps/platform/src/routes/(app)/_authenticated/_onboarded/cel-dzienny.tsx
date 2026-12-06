import { oralExamAccess, writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import {
  oralDailyPlanQueryOptions,
  oralReviewPreviewQueryOptions,
} from '@inzpro/queries/modules/oral-study/queries'
import {
  dailyPlanQueryOptions,
  reviewPreviewQueryOptions,
} from '@inzpro/queries/modules/written-study/queries'
import { hasExamAccess } from '@inzpro/utils/exam-access'
import { createFileRoute } from '@tanstack/react-router'
import { constVoid } from 'effect/Function'
import { seo } from '~platform/config/app'
import { DailyGoalPage } from '~platform/features/start/DailyGoalPage'
import { apiHttpClient } from '~platform/lib/api-client'

export const Route = createFileRoute('/(app)/_authenticated/_onboarded/cel-dzienny')({
  loader: ({ context: { queryClient, session, selectedPath } }) => {
    const params = { qualificationPathId: selectedPath.id }

    if (hasExamAccess(selectedPath.accessScope, writtenExamAccess)) {
      void Promise.all([
        queryClient.query(dailyPlanQueryOptions(apiHttpClient, session.user.id, { params })),
        queryClient.query(
          reviewPreviewQueryOptions(apiHttpClient, session.user.id, { params, query: {} }),
        ),
      ]).catch(constVoid)
    }

    if (hasExamAccess(selectedPath.accessScope, oralExamAccess)) {
      void Promise.all([
        queryClient.query(oralDailyPlanQueryOptions(apiHttpClient, session.user.id, { params })),
        queryClient.query(
          oralReviewPreviewQueryOptions(apiHttpClient, session.user.id, { params, query: {} }),
        ),
      ]).catch(constVoid)
    }
  },
  staticData: { backLabel: 'Cel dzienny' },
  component: DailyGoalPage,
  head: () => ({ meta: seo({ title: 'Cel dzienny' }) }),
})
