import { examFeedbackQueryOptions } from '@inzpro/queries/modules/submissions/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~platform/config/app'
import { ExamFeedbackPage } from '~platform/features/submissions/ExamFeedbackPage'
import { ExamFeedbackSearch } from '~platform/features/submissions/validation'
import { apiHttpClient } from '~platform/lib/api-client'

export const Route = createFileRoute('/(app)/_authenticated/_onboarded/ankieta-po-egzaminie')({
  validateSearch: Schema.toStandardSchemaV1(ExamFeedbackSearch),
  loader: ({ context: { queryClient, session, selectedPath } }) => {
    void queryClient
      .query(
        examFeedbackQueryOptions(apiHttpClient, session.user.id, {
          params: { qualificationPathId: selectedPath.id },
        }),
      )
      .catch(constVoid)
  },
  staticData: { backLabel: 'Ankieta po egzaminie' },
  component: ExamFeedbackPage,
  head: () => ({
    meta: seo({ title: 'Ankieta po egzaminie' }),
  }),
})
