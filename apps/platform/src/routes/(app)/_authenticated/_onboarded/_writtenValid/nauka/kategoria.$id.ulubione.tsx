import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { seo } from '~platform/config/app'
import { CategoryFavoritesPage } from '~platform/features/written/CategoryFavoritesPage'

export const Route = createFileRoute(
  '/(app)/_authenticated/_onboarded/_writtenValid/nauka/kategoria/$id/ulubione',
)({
  params: {
    parse: params => ({ id: Schema.decodeSync(ReferenceDocumentId)(params.id) }),
  },
  staticData: { backLabel: 'Ulubione z kategorii' },
  component: CategoryFavoritesPage,
  head: () => ({ meta: seo({ title: 'Ulubione z kategorii' }) }),
})
