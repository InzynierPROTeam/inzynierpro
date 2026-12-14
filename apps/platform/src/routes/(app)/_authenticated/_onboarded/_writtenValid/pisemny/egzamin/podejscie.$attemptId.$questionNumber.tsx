import {
  abandonedAttempt,
  finishedAttempt,
  pausedAttempt,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import {
  attemptQuestionQueryOptions,
  mockExamAttemptQueryOptions,
} from '@inzpro/queries/modules/mock-exams/queries'
import { createFileRoute, redirect } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~platform/config/app'
import { AttemptPage } from '~platform/features/mockExam/AttemptPage'
import { AttemptQuestionRouteParams } from '~platform/features/mockExam/validation'
import { apiHttpClient } from '~platform/lib/api-client'

export const Route = createFileRoute(
  '/(app)/_authenticated/_onboarded/_writtenValid/pisemny/egzamin/podejscie/$attemptId/$questionNumber',
)({
  params: {
    parse: params => Schema.decodeSync(AttemptQuestionRouteParams)(params),
    stringify: params => ({
      attemptId: params.attemptId,
      questionNumber: String(params.questionNumber),
    }),
  },
  loader: async ({ context: { queryClient, session, selectedPath }, params }) => {
    const attemptParams = { qualificationPathId: selectedPath.id, attemptId: params.attemptId }

    const attempt = await queryClient.query(
      mockExamAttemptQueryOptions(apiHttpClient, session.user.id, { params: attemptParams }),
    )

    if (attempt?.status === abandonedAttempt) {
      throw redirect({ to: '/pisemny/egzamin', replace: true })
    }

    if (attempt?.status === finishedAttempt) {
      throw redirect({
        to: '/pisemny/egzamin/podejscie/$attemptId/podsumowanie',
        params: { attemptId: params.attemptId },
        replace: true,
      })
    }

    if (attempt?.status !== pausedAttempt) {
      void queryClient
        .query(
          attemptQuestionQueryOptions(apiHttpClient, session.user.id, {
            params: { ...attemptParams, position: params.questionNumber },
          }),
        )
        .catch(constVoid)
    }
  },
  component: AttemptPage,
  head: ({ params }) => ({
    meta: seo({ title: `Egzamin – pytanie ${params.questionNumber}` }),
  }),
})
