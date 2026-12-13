import type { WrittenRevision } from '@inzpro/api-contracts/modules/content-catalogue/responses'
import { DocumentPageNumber } from '@inzpro/domain/modules/learning-content/document-edition'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { writtenAnswerCount } from '@inzpro/domain/modules/learning-content/question-draft'
import { directBasisReference } from '@inzpro/domain/modules/learning-content/question-reference'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { RichContent, richContentVersion } from '@inzpro/rich-content/rich-content'
import { Schema } from 'effect'

import type { DraftValues } from '../validation'

export const emptyDraft = (): DraftValues => ({
  documentId: '',
  pathIds: undefined,
  body: '',
  answers: Array.from({ length: writtenAnswerCount }, () => ''),
  correctAnswerIndex: 0,
  explanation: Schema.decodeSync(RichContent)({
    version: richContentVersion,
    doc: { type: 'doc', content: [{ type: 'paragraph' }] },
  }),
  references: [],
})

export const newReference = (documentId: string): DraftValues['references'][number] => ({
  key: crypto.randomUUID(),
  documentId,
  address: '',
  page: '',
  kind: directBasisReference,
  isCritical: true,
})

export const toDraft = (revision: WrittenRevision, documentId: string): DraftValues => ({
  documentId,
  pathIds: undefined,
  body: revision.body,
  answers: revision.answers.map(answer => answer.text),
  correctAnswerIndex: revision.answers.findIndex(answer => answer.isCorrect),
  explanation: Schema.decodeUnknownSync(RichContent)(revision.explanation.content),
  references: revision.references.map(({ document, address, page, kind, isCritical }) => ({
    key: crypto.randomUUID(),
    documentId: document.id,
    address: address ?? '',
    page: page === null ? '' : String(page),
    kind,
    isCritical,
  })),
})

export const pageNumberOf = (page: string) => {
  const number = Number(page)

  return Schema.is(DocumentPageNumber)(number) ? number : null
}

export const toDraftContent = ({
  body,
  answers,
  correctAnswerIndex,
  explanation,
  references,
}: DraftValues) => ({
  body: body.trim(),
  answers: answers.map((text, index) => ({
    text: text.trim(),
    isCorrect: index === correctAnswerIndex,
  })),
  explanation,
  references: references.map(({ documentId, address, page, kind, isCritical }) => ({
    documentId: ReferenceDocumentId.make(documentId),
    address: address ? DocumentSectionAddress.make(address) : null,
    page: page ? DocumentPageNumber.make(Number(page)) : null,
    kind,
    isCritical,
  })),
})
