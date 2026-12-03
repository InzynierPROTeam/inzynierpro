import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { seo } from '~platform/config/app'
import { OralCategoryFavoritesPage } from '~platform/features/oral/OralCategoryFavoritesPage'

export const Route = createFileRoute(
  '/(app)/_authenticated/_onboarded/_oralValid/ustny/kategoria/$id/ulubione',
)({
  params: {
    parse: params => ({ id: Schema.decodeSync(OralQuestionCategoryId)(params.id) }),
  },
  staticData: { backLabel: 'Ulubione z kategorii' },
  component: OralCategoryFavoritesPage,
  head: () => ({ meta: seo({ title: 'Ulubione z kategorii' }) }),
})
