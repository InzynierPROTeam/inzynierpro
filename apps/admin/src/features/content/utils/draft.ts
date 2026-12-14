import { type RevisionReference } from '@inzpro/api-contracts/modules/content-catalogue/responses'
import { DocumentPageNumber } from '@inzpro/domain/modules/learning-content/document-edition'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { directBasisReference } from '@inzpro/domain/modules/learning-content/question-reference'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { RichContent, richContentVersion } from '@inzpro/rich-content/rich-content'
import { Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'

import { type DraftReferenceValue } from '../validation'

export const blankRichContent = () =>
  Schema.decodeSync(RichContent)({
    version: richContentVersion,
    doc: { type: 'doc', content: [{ type: 'paragraph' }] },
  })

export const newReference = (documentId: string): DraftReferenceValue => ({
  key: SecureRandom.uuidV7Unsafe(),
  documentId,
  address: '',
  page: '',
  kind: directBasisReference,
  isCritical: true,
})

export const toReferenceValues = (references: ReadonlyArray<RevisionReference>) =>
  references.map(({ position, document, address, page, kind, isCritical }) => ({
    key: `saved-${position}`,
    documentId: document.id,
    address: address ?? '',
    page: page === null ? '' : String(page),
    kind,
    isCritical,
  }))

export const pageNumberOf = (page: string) => {
  const number = Number(page)

  return Schema.is(DocumentPageNumber)(number) ? number : null
}

export const toReferencePayload = (references: ReadonlyArray<DraftReferenceValue>) =>
  references.map(({ documentId, address, page, kind, isCritical }) => ({
    documentId: ReferenceDocumentId.make(documentId),
    address: address ? DocumentSectionAddress.make(address) : null,
    page: page ? DocumentPageNumber.make(Number(page)) : null,
    kind,
    isCritical,
  }))
