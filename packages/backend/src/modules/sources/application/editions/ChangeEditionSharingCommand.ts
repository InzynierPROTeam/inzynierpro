import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { changeEditionSharingOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import * as EditionRules from '../../domain/editions/EditionRules.js'
import type { EditionSharing } from '../../domain/SourceModel.js'
import { EditionRepository } from '../ports/EditionRepository.js'
import { SourceReader } from '../ports/SourceReader.js'
import { ReferenceDocuments } from '../ReferenceDocuments.js'
import * as EditionDraft from './EditionDraft.js'

type Input = {
  readonly actorId: UserId
  readonly editionId: DocumentEditionId
  readonly sharing: EditionSharing
}

export const execute = Effect.fn('Sources.ChangeEditionSharingCommand.execute')(function* (
  input: Input,
) {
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

        yield* editionRepository.lockEdition(id)

        const referenceDocuments = yield* ReferenceDocuments
        const edition = yield* referenceDocuments.requireEdition(id)

        if (Option.isSome(edition.publishedAt)) {
          yield* EditionRules.requireStructure(
            input.sharing.availability,
            yield* sourceReader.hasSections(id),
          )
        }

        yield* EditionDraft.requireFile({ ...input.sharing, pdfAssetId: edition.pdfAssetId })
        yield* editionRepository.share({ ...input.sharing, id })

        return { id }
      }),
      ({ id: resourceId }) => ({ operation: changeEditionSharingOperation, resourceId }),
    ),
  )
})
