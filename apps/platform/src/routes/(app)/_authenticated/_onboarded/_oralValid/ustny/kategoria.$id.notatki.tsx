import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { seo } from '~platform/config/app'
import { OralCategoryQuestionNotesPage } from '~platform/features/oral/OralCategoryQuestionNotesPage'

export const Route = createFileRoute(
  '/(app)/_authenticated/_onboarded/_oralValid/ustny/kategoria/$id/notatki',
)({
  params: {
    parse: params => ({ id: Schema.decodeSync(OralQuestionCategoryId)(params.id) }),
  },
  staticData: { backLabel: 'Notatki z kategorii' },
  component: OralCategoryQuestionNotesPage,
  head: () => ({ meta: seo({ title: 'Notatki z kategorii' }) }),
})
