import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Card, CardHeader, CardTitle } from '@inzpro/ui/components/card'
import type React from 'react'
import { FavoritesLinkTileContent } from '~platform/features/favorites/components/FavoritesLinkTileContent'

type CategoryFavoritesCardProps = { categoryId: ReferenceDocumentId }

export const CategoryFavoritesCard: React.FC<CategoryFavoritesCardProps> = ({ categoryId }) => {
  return (
    <Card
      role="region"
      aria-label="Ulubione z kategorii"
      className="flex-1"
    >
      <CardHeader>
        <CardTitle>
          <h2>Ulubione z kategorii</h2>
        </CardTitle>
      </CardHeader>
      <FavoritesLinkTileContent documentId={categoryId} />
    </Card>
  )
}
