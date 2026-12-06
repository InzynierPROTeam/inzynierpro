import type { FavoriteQuestionItem } from '@inzpro/api-contracts/modules/written-study/responses'
import type React from 'react'

type QuestionDocumentLabelProps = {
  document: Pick<FavoriteQuestionItem['document'], 'abbreviation' | 'title'>
}

export const QuestionDocumentLabel: React.FC<QuestionDocumentLabelProps> = ({ document }) => (
  <>
    <span className="text-foreground font-medium">{document.abbreviation}</span>{' '}
    <span className="text-muted-foreground/70">({document.title})</span>
  </>
)
