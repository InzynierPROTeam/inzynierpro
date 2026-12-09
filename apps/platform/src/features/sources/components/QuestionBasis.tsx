import type { QuestionReference } from '@inzpro/api-contracts/modules/learning-content/responses'
import type React from 'react'
import { QuestionSectionItem } from '~platform/components/QuestionSectionItem'

import { DocumentReferenceLink } from './DocumentReferenceLink'
import { ReferenceExcerptText } from './ReferenceExcerptText'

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
    {reference.excerpt !== null && (
      <ReferenceExcerptText
        excerpt={reference.excerpt}
        citedAddress={reference.address}
      />
    )}
  </QuestionSectionItem>
)
