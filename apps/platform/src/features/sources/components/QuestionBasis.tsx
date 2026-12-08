import type { QuestionReference } from '@inzpro/api-contracts/modules/learning-content/responses'
import type React from 'react'
import { QuestionSectionItem } from '~platform/components/QuestionSectionItem'

import { DocumentFragmentText } from './DocumentFragmentText'
import { DocumentReferenceLink } from './DocumentReferenceLink'

type QuestionBasisProps = { reference: QuestionReference }

export const QuestionBasis: React.FC<QuestionBasisProps> = ({ reference }) => (
  <QuestionSectionItem
    variant="background-soft"
    title={
      <span>
        Podstawa: <DocumentReferenceLink reference={reference} />
      </span>
    }
  >
    <p className="text-muted-foreground">{reference.document.title}</p>
    {reference.fragment !== null && <DocumentFragmentText sections={reference.fragment} />}
  </QuestionSectionItem>
)
