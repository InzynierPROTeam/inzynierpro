import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Card, CardHeader, CardTitle } from '@inzpro/ui/components/card'
import type React from 'react'
import { QuestionNotesLinkTileContent } from '~platform/features/questionNotes/components/QuestionNotesLinkTileContent'

type CategoryNotesCardProps = { categoryId: ReferenceDocumentId }

export const CategoryNotesCard: React.FC<CategoryNotesCardProps> = ({ categoryId }) => (
  <Card
    role="region"
    aria-label="Notatki z kategorii"
    className="flex-1"
  >
    <CardHeader>
      <CardTitle>
        <h2>Notatki z kategorii</h2>
      </CardTitle>
    </CardHeader>
    <QuestionNotesLinkTileContent documentId={categoryId} />
  </Card>
)
