import type { Uuid } from '@inzpro/domain/common/id'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { VerificationReasoning } from '@inzpro/domain/modules/learning-content/question-draft'
import { workKindReferenceCheck, workStatusDone } from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Layer, Option } from 'effect'
import { ReferenceCheckRepository } from '~backend/modules/editorial-work/application/ports/ReferenceCheckRepository.js'
import { WorkItemRepository } from '~backend/modules/editorial-work/application/ports/WorkItemRepository.js'
import * as SqlReferenceCheckRepository from '~backend/modules/editorial-work/infrastructure/persistence/SqlReferenceCheckRepository.js'
import * as SqlWorkItemRepository from '~backend/modules/editorial-work/infrastructure/persistence/SqlWorkItemRepository.js'

export const verifiedCheck = Effect.fnUntraced(
  function* (check: {
    readonly actorId: UserId
    readonly fromEditionId: DocumentEditionId
    readonly toEditionId: DocumentEditionId
    readonly questionId: Uuid
    readonly revisionId: Uuid
    readonly address: DocumentSectionAddress
  }) {
    const workItemRepository = yield* WorkItemRepository
    const referenceCheckRepository = yield* ReferenceCheckRepository
    const { actorId, address, ...checked } = check

    const itemId = yield* workItemRepository.create({
      kind: workKindReferenceCheck,
      title: Option.none(),
      description: '',
      priority: 'normal',
      status: workStatusDone,
      previousId: Option.none(),
      questionId: Option.none(),
    })

    yield* referenceCheckRepository.add({
      ...checked,
      questionKind: 'written_question',
      itemId,
      fragments: [{ beforeAddress: Option.some(address), afterAddress: Option.some(address) }],
    })
    yield* referenceCheckRepository.addVerification(
      itemId,
      actorId,
      VerificationReasoning.make('Test-only verification'),
    )
  },
  Effect.provide(Layer.merge(SqlReferenceCheckRepository.layer, SqlWorkItemRepository.layer)),
)
