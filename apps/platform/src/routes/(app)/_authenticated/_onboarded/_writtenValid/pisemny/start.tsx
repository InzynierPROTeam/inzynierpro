import {
  latestSessionQueryOptions,
  sessionPreviewQueryOptions,
} from '@inzpro/queries/modules/written-study/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~platform/config/app'
import { StartLearningSessionPage } from '~platform/features/learningSession/StartLearningSessionPage'
import { LearningPreviewSearch } from '~platform/features/learningSession/validation'
import { apiHttpClient } from '~platform/lib/api-client'

export const Route = createFileRoute(
  '/(app)/_authenticated/_onboarded/_writtenValid/pisemny/start',
)({
  validateSearch: Schema.toStandardSchemaV1(LearningPreviewSearch),
  loaderDeps: ({ search }) => ({
    documentId: search['akt-prawny'],
    fromDocumentId: search['obecny-akt-prawny'],
  }),
  loader: ({ context: { queryClient, session, selectedPath }, deps }) => {
    const params = { qualificationPathId: selectedPath.id }

    void queryClient
      .query(
        latestSessionQueryOptions(apiHttpClient, session.user.id, {
          params,
          query: { documentId: deps.documentId },
        }),
      )
      .catch(constVoid)
    void queryClient
      .query(sessionPreviewQueryOptions(apiHttpClient, session.user.id, { params, query: deps }))
      .catch(constVoid)
  },
  staticData: { backLabel: 'Sesja nauki' },
  component: StartLearningSessionPage,
  head: () => ({ meta: seo({ title: 'Zacznij sesję nauki' }) }),
})
