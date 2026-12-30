import type { Uuid } from '@inzpro/domain/common/id'
import type {
  GuidelinesKind,
  GuidelinesVersionNumber,
} from '@inzpro/domain/modules/guidelines/guidelines'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import type { QuestionContentRevisionKind } from '@inzpro/domain/modules/learning-content/question-content-revision'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import type { DateTime, Option } from 'effect'

type GuidelinesRead = { readonly kind: GuidelinesKind; readonly version: GuidelinesVersionNumber }

export type ProposalSource = {
  readonly documentId: ReferenceDocumentId
  readonly editionId: DocumentEditionId
  readonly currentEditionId: DocumentEditionId
  readonly address: DocumentSectionAddress
  readonly changed: boolean
}

export type ProposalBasis = {
  readonly readRevisionId: Uuid
  readonly currentRevisionId: Uuid
}

export type NewContentProposal = {
  readonly kind: QuestionContentRevisionKind
  readonly revisionId: Uuid
  readonly authorId: UserId
  readonly guidelinesVersions: readonly [GuidelinesRead, ...Array<GuidelinesRead>]
  readonly itemId: WorkItemId
  readonly basis: Option.Option<ProposalBasis>
  readonly sources: ReadonlyArray<ProposalSource>
}

export type ContentProposal = Omit<NewContentProposal, 'authorId'> & {
  readonly authorName: Option.Option<string>
  readonly createdAt: DateTime.Utc
  readonly flagged: boolean
  readonly clearedAt: Option.Option<DateTime.Utc>
  readonly clearedByName: Option.Option<string>
}
