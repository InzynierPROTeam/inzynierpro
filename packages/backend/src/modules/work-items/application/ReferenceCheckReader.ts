import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import type { VerificationReasoning } from '@inzpro/domain/modules/learning-content/question-draft'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Context, type Effect, type Option } from 'effect'
import type { EditionPair } from '~backend/modules/learning-content/domain/EditionImpactModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  AffectedQuestion,
  CheckedFragment,
  ReferenceCheck,
} from '../domain/ReferenceCheckModel.js'

export class ReferenceCheckReader extends Context.Service<
  ReferenceCheckReader,
  {
    readonly essentialAddresses: (
      documentId: ReferenceDocumentId,
      revisionId: AffectedQuestion['revisionId'],
    ) => Effect.Effect<ReadonlyArray<DocumentSectionAddress>, InfrastructureError>
    readonly affected: (
      documentId: ReferenceDocumentId,
      addresses: ReadonlyArray<DocumentSectionAddress>,
    ) => Effect.Effect<
      ReadonlyArray<AffectedQuestion & { readonly address: DocumentSectionAddress }>,
      InfrastructureError
    >
    readonly exists: (
      check: EditionPair & AffectedQuestion,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly isQuestionRevisionCurrent: (
      check: AffectedQuestion,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly find: (
      id: WorkItemId,
    ) => Effect.Effect<Option.Option<ReferenceCheck>, InfrastructureError>
    readonly decisions: (
      pair: EditionPair,
    ) => Effect.Effect<ReadonlyArray<CheckedFragment>, InfrastructureError>
    readonly verification: (
      id: WorkItemId,
    ) => Effect.Effect<Option.Option<typeof VerificationReasoning.Type>, InfrastructureError>
  }
>()('api/modules/work-items/ReferenceCheckReader') {}
