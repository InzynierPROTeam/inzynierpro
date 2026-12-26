import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  type DocumentEditionId,
  noPreviousEditionRefusal,
  relocationSourceMissingRefusal,
  relocationTargetMissingRefusal,
} from '@inzpro/domain/modules/learning-content/document-edition'
import { recordRelocationOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { RelocationRefused, SourceConflict } from '../../domain/SourceErrors.js'
import type { EditionRelocation } from '../../domain/SourceModel.js'
import { EditionRepository } from '../ports/EditionRepository.js'
import { ReferenceDocumentReader } from '../ports/ReferenceDocumentReader.js'
import { SourceReader } from '../ports/SourceReader.js'
import * as EditionDraft from './EditionDraft.js'

type Input = {
  readonly actorId: UserId
  readonly editionId: DocumentEditionId
  readonly relocation: EditionRelocation
}

export const execute = Effect.fn('Sources.RecordRelocationCommand.execute')(function* (
  input: Input,
) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const editionRepository = yield* EditionRepository
  const referenceDocumentReader = yield* ReferenceDocumentReader
  const sourceReader = yield* SourceReader

  return yield* transaction.run(
    staffChanges.perform(
      input.actorId,
      sourcesManagePermission,
      Effect.gen(function* () {
        const { editionId: id, relocation } = input
        const edition = yield* EditionDraft.lockDraft(id)

        if (
          relocation.fromAddress === relocation.toAddress ||
          (yield* sourceReader.hasRelocation(id, relocation.fromAddress))
        ) {
          return yield* new SourceConflict()
        }

        const previous = yield* sourceReader.previousStructuredEdition(
          edition.documentId,
          edition.effectiveFrom,
          Option.some(id),
        )

        if (Option.isNone(previous)) {
          return yield* new RelocationRefused({ reason: noPreviousEditionRefusal })
        }

        const sources = yield* referenceDocumentReader.editionSectionsAt(previous.value.id, [
          relocation.fromAddress,
        ])

        if (sources.length === 0) {
          return yield* new RelocationRefused({ reason: relocationSourceMissingRefusal })
        }

        const targets = yield* referenceDocumentReader.editionSectionsAt(id, [relocation.toAddress])

        if (targets.length === 0) {
          return yield* new RelocationRefused({ reason: relocationTargetMissingRefusal })
        }

        yield* editionRepository.addRelocation(id, previous.value.id, relocation)

        return { id }
      }),
      () => ({ operation: recordRelocationOperation, resourceId: input.editionId }),
    ),
  )
})
