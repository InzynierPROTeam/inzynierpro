import { pathScopeQueryOptions } from '@inzpro/queries/modules/learning-content/queries'
import {
  documentsInfiniteQueryOptions,
  latestSessionQueryOptions,
  reviewPreviewQueryOptions,
  reviewSessionQueryOptions,
} from '@inzpro/queries/modules/written-study/queries'
import { createFileRoute } from '@tanstack/react-router'
import { constVoid } from 'effect/Function'
import { seo } from '~platform/config/app'
import { WrittenStudyPage } from '~platform/features/written/WrittenStudyPage'
import { apiHttpClient } from '~platform/lib/api-client'

export const Route = createFileRoute('/(app)/_authenticated/_onboarded/_writtenValid/pisemny/')({
  loader: ({ context: { queryClient, session, selectedPath } }) => {
    const params = { qualificationPathId: selectedPath.id }

    void Promise.all([
      queryClient.query(pathScopeQueryOptions(apiHttpClient, session.user.id, { params })),
      queryClient.query(
        latestSessionQueryOptions(apiHttpClient, session.user.id, { params, query: {} }),
      ),
      queryClient.query(
        reviewSessionQueryOptions(apiHttpClient, session.user.id, { params, query: {} }),
      ),
      queryClient.query(
        reviewPreviewQueryOptions(apiHttpClient, session.user.id, { params, query: {} }),
      ),
      queryClient.infiniteQuery(
        documentsInfiniteQueryOptions(apiHttpClient, session.user.id, { query: {}, params }),
      ),
    ]).catch(constVoid)
  },
  staticData: { backLabel: 'Egzamin pisemny' },
  component: WrittenStudyPage,
  head: () => ({ meta: seo({ title: 'Przygotowanie do egzaminu pisemnego' }) }),
})
