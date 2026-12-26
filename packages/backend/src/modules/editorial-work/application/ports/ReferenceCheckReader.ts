import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import type { VerificationReasoning } from '@inzpro/domain/modules/learning-content/question-draft'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Context, type Effect, type Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  AffectedQuestion,
  CheckedEditions,
  CheckedFragment,
  ReferenceCheck,
} from '../../domain/ReferenceCheck.js'

export type AffectedReference = AffectedQuestion & { readonly address: DocumentSectionAddress }

export class ReferenceCheckReader extends Context.Service<
  ReferenceCheckReader,
  {
    readonly refersToEdition: (
      editionId: DocumentEditionId,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly find: (
      id: WorkItemId,
    ) => Effect.Effect<Option.Option<ReferenceCheck>, InfrastructureError>
    readonly exists: (
      check: CheckedEditions & AffectedQuestion,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly affected: (
      documentId: ReferenceDocumentId,
      addresses: ReadonlyArray<DocumentSectionAddress>,
    ) => Effect.Effect<ReadonlyArray<AffectedReference>, InfrastructureError>
    readonly essentialAddresses: (
      documentId: ReferenceDocumentId,
      revisionId: AffectedQuestion['revisionId'],
    ) => Effect.Effect<ReadonlyArray<DocumentSectionAddress>, InfrastructureError>
    readonly isRevisionCurrent: (
      question: AffectedQuestion,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly decisions: (
      editions: CheckedEditions,
    ) => Effect.Effect<ReadonlyArray<CheckedFragment>, InfrastructureError>
    readonly verification: (
      id: WorkItemId,
    ) => Effect.Effect<Option.Option<typeof VerificationReasoning.Type>, InfrastructureError>
  }
>()('backend/editorial-work/ReferenceCheckReader') {}
