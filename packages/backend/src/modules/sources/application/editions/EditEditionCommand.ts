import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { editEditionOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { SourceConflict } from '../../domain/SourceErrors.js'
import type { EditionDetails } from '../../domain/SourceModel.js'
import { EditionRepository } from '../ports/EditionRepository.js'
import { SourceReader } from '../ports/SourceReader.js'
import * as EditionDraft from './EditionDraft.js'

type Input = {
  readonly actorId: UserId
  readonly editionId: DocumentEditionId
  readonly edition: EditionDetails
}

export const execute = Effect.fn('Sources.EditEditionCommand.execute')(function* (input: Input) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const editionRepository = yield* EditionRepository
  const sourceReader = yield* SourceReader

  return yield* transaction.run(
    staffChanges.perform(
      input.actorId,
      sourcesManagePermission,
      Effect.gen(function* () {
        const id = input.editionId
        const current = yield* EditionDraft.lockDraft(id)

        const replacesFile =
          Option.getOrNull(input.edition.pdfAssetId) !== Option.getOrNull(current.pdfAssetId)

        if (replacesFile && (yield* sourceReader.hasOfficialFiles(id))) {
          return yield* new SourceConflict()
        }

        yield* EditionDraft.requireFile(input.edition)
        yield* editionRepository.edit({ ...input.edition, id })

        return { id }
      }),
      ({ id: resourceId }) => ({ operation: editEditionOperation, resourceId }),
    ),
  )
})
