import type { Uuid } from '@inzpro/domain/common/id'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import type { VerificationReasoning } from '@inzpro/domain/modules/learning-content/question-draft'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Context, Effect, Layer, type Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  AffectedQuestion,
  CheckedEditions,
  CheckedFragment,
  ReferenceCheck,
} from '../domain/ReferenceCheck.js'
import { ReferenceCheckReader } from './ports/ReferenceCheckReader.js'

export class ReferenceCheckRecords extends Context.Service<
  ReferenceCheckRecords,
  {
    readonly refersToEdition: (
      editionId: DocumentEditionId,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly find: (
      id: WorkItemId,
    ) => Effect.Effect<Option.Option<ReferenceCheck>, InfrastructureError>
    readonly isRevisionCurrent: (
      question: AffectedQuestion,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly essentialAddresses: (
      documentId: ReferenceDocumentId,
      revisionId: Uuid,
    ) => Effect.Effect<ReadonlyArray<DocumentSectionAddress>, InfrastructureError>
    readonly decisions: (
      editions: CheckedEditions,
    ) => Effect.Effect<ReadonlyArray<CheckedFragment>, InfrastructureError>
    readonly verification: (
      id: WorkItemId,
    ) => Effect.Effect<Option.Option<typeof VerificationReasoning.Type>, InfrastructureError>
  }
>()('backend/editorial-work/ReferenceCheckRecords') {
  static readonly layer = Layer.effect(
    ReferenceCheckRecords,
    Effect.gen(function* () {
      const referenceCheckReader = yield* ReferenceCheckReader

      return ReferenceCheckRecords.of({
        refersToEdition: Effect.fn('EditorialWork.ReferenceCheckRecords.refersToEdition')(
          editionId => referenceCheckReader.refersToEdition(editionId),
        ),
        find: Effect.fn('EditorialWork.ReferenceCheckRecords.find')(id =>
          referenceCheckReader.find(id),
        ),
        isRevisionCurrent: Effect.fn('EditorialWork.ReferenceCheckRecords.isRevisionCurrent')(
          question => referenceCheckReader.isRevisionCurrent(question),
        ),
        essentialAddresses: Effect.fn('EditorialWork.ReferenceCheckRecords.essentialAddresses')(
          (documentId, revisionId) =>
            referenceCheckReader.essentialAddresses(documentId, revisionId),
        ),
        decisions: Effect.fn('EditorialWork.ReferenceCheckRecords.decisions')(editions =>
          referenceCheckReader.decisions(editions),
        ),
        verification: Effect.fn('EditorialWork.ReferenceCheckRecords.verification')(id =>
          referenceCheckReader.verification(id),
        ),
      })
    }),
  )
}
