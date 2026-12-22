import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import type { VerificationReasoning } from '@inzpro/domain/modules/learning-content/question-draft'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Context, type Effect, type Option } from 'effect'
import type { EditionPair } from '~backend/modules/learning-content/domain/EditionImpactModel.js'

import type {
  AffectedQuestion,
  CheckedFragment,
  ReferenceCheck,
} from '../domain/ReferenceCheckModel.js'
import type { WorkError } from './Errors.js'

export class ReferenceCheckReader extends Context.Service<
  ReferenceCheckReader,
  {
    readonly essentialAddresses: (
      documentId: ReferenceDocumentId,
      revisionId: AffectedQuestion['revisionId'],
    ) => Effect.Effect<ReadonlyArray<DocumentSectionAddress>, WorkError>
    readonly affected: (
      documentId: ReferenceDocumentId,
      addresses: ReadonlyArray<DocumentSectionAddress>,
    ) => Effect.Effect<
      ReadonlyArray<AffectedQuestion & { readonly address: DocumentSectionAddress }>,
      WorkError
    >
    readonly exists: (check: EditionPair & AffectedQuestion) => Effect.Effect<boolean, WorkError>
    readonly isQuestionRevisionCurrent: (
      check: AffectedQuestion,
    ) => Effect.Effect<boolean, WorkError>
    readonly find: (id: WorkItemId) => Effect.Effect<Option.Option<ReferenceCheck>, WorkError>
    readonly decisions: (
      pair: EditionPair,
    ) => Effect.Effect<ReadonlyArray<CheckedFragment>, WorkError>
    readonly verification: (
      id: WorkItemId,
    ) => Effect.Effect<Option.Option<typeof VerificationReasoning.Type>, WorkError>
  }
>()('api/modules/work-items/ReferenceCheckReader') {}
