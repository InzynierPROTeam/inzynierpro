import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  documentQueryOptions,
  questionNotesInfiniteQueryOptions,
} from '@inzpro/queries/modules/written-study/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~platform/config/app'
import { CategoryQuestionNotesPage } from '~platform/features/written/CategoryQuestionNotesPage'
import { apiHttpClient } from '~platform/lib/api-client'

export const Route = createFileRoute(
  '/(app)/_authenticated/_onboarded/_writtenValid/pisemny/kategoria/$id/notatki',
)({
  params: {
    parse: params => ({ id: Schema.decodeSync(ReferenceDocumentId)(params.id) }),
  },
  loader: ({ context: { queryClient, session, selectedPath }, params }) => {
    void Promise.all([
      queryClient.query(
        documentQueryOptions(apiHttpClient, session.user.id, {
          params: { qualificationPathId: selectedPath.id, documentId: params.id },
        }),
      ),
      queryClient.infiniteQuery(
        questionNotesInfiniteQueryOptions(apiHttpClient, session.user.id, {
          params: { qualificationPathId: selectedPath.id },
          query: { documentId: params.id },
        }),
      ),
    ]).catch(constVoid)
  },
  staticData: { backLabel: 'Notatki z kategorii' },
  component: CategoryQuestionNotesPage,
  head: () => ({ meta: seo({ title: 'Notatki z kategorii' }) }),
})
