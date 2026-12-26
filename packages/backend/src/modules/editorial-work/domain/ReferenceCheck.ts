import type { Uuid } from '@inzpro/domain/common/id'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import type { QuestionContentRevisionKind } from '@inzpro/domain/modules/learning-content/question-content-revision'
import type { VerificationReasoning } from '@inzpro/domain/modules/learning-content/question-draft'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import type { Option } from 'effect'

export type CheckedEditions = {
  readonly fromEditionId: DocumentEditionId
  readonly toEditionId: DocumentEditionId
}

export type FragmentAddresses = {
  readonly beforeAddress: Option.Option<DocumentSectionAddress>
  readonly afterAddress: Option.Option<DocumentSectionAddress>
}

export type AffectedQuestion = {
  readonly questionKind: QuestionContentRevisionKind
  readonly questionId: Uuid
  readonly revisionId: Uuid
}

export type ReferenceCheck = CheckedEditions &
  AffectedQuestion & {
    readonly itemId: WorkItemId
    readonly fragments: ReadonlyArray<FragmentAddresses>
  }

export type CheckedFragment = FragmentAddresses & {
  readonly id: Uuid
  readonly itemId: WorkItemId
  readonly reasoning: typeof VerificationReasoning.Type
}
