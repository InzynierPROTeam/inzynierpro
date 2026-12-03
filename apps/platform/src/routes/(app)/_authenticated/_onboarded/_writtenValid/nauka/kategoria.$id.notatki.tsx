import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { seo } from '~platform/config/app'
import { CategoryQuestionNotesPage } from '~platform/features/written/CategoryQuestionNotesPage'

export const Route = createFileRoute(
  '/(app)/_authenticated/_onboarded/_writtenValid/nauka/kategoria/$id/notatki',
)({
  params: {
    parse: params => ({ id: Schema.decodeSync(ReferenceDocumentId)(params.id) }),
  },
  staticData: { backLabel: 'Notatki z kategorii' },
  component: CategoryQuestionNotesPage,
  head: () => ({ meta: seo({ title: 'Notatki z kategorii' }) }),
})
