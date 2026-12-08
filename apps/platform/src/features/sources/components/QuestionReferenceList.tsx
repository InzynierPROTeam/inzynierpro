import type { QuestionReference } from '@inzpro/api-contracts/modules/learning-content/responses'
import type React from 'react'
import { QuestionSectionItem } from '~platform/components/QuestionSectionItem'

import { DocumentReferenceLink } from './DocumentReferenceLink'

type QuestionReferenceListProps = {
  title: string
  references: ReadonlyArray<QuestionReference>
}

export const QuestionReferenceList: React.FC<QuestionReferenceListProps> = ({
  title,
  references,
}) =>
  references.length > 0 && (
    <QuestionSectionItem
      variant="background-soft"
      title={title}
    >
      <ul className="flex list-disc flex-col gap-1 ps-5">
        {references.map(reference => (
          <li key={`${reference.document.code}-${reference.address ?? reference.page ?? ''}`}>
            <DocumentReferenceLink reference={reference} />
          </li>
        ))}
      </ul>
    </QuestionSectionItem>
  )
