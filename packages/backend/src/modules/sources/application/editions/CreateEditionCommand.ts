import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { createEditionOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { ReferenceDocumentNotFound } from '../../domain/SourceErrors.js'
import type { EditionDetails } from '../../domain/SourceModel.js'
import { EditionRepository } from '../ports/EditionRepository.js'
import { SourceReader } from '../ports/SourceReader.js'
import * as EditionDraft from './EditionDraft.js'

type Input = {
  readonly actorId: UserId
  readonly documentId: ReferenceDocumentId
  readonly edition: EditionDetails
}

export const execute = Effect.fn('Sources.CreateEditionCommand.execute')(function* (input: Input) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const editionRepository = yield* EditionRepository
  const sourceReader = yield* SourceReader

  return yield* transaction.run(
    staffChanges.perform(
      input.actorId,
      sourcesManagePermission,
      Effect.gen(function* () {
        if (Option.isNone(yield* sourceReader.find(input.documentId))) {
          return yield* new ReferenceDocumentNotFound()
        }

        yield* EditionDraft.requireFile(input.edition)

        return yield* editionRepository.create({
          ...input.edition,
          documentId: input.documentId,
        })
      }),
      ({ id: resourceId }) => ({ operation: createEditionOperation, resourceId }),
    ),
  )
})
