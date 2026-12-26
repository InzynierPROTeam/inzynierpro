import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { removeUnitOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { positionSections } from '../../domain/DocumentSectionRules.js'
import { documentTree, inDocumentOrder } from '../../domain/DocumentSectionRules.js'
import * as BuildWarningRules from '../../domain/editions/BuildWarningRules.js'
import { SourceConflict } from '../../domain/SourceErrors.js'
import { EditionRepository } from '../ports/EditionRepository.js'
import { EliBuildReader } from '../ports/EliBuildReader.js'
import { EliBuildRepository } from '../ports/EliBuildRepository.js'
import { ReferenceDocumentReader } from '../ports/ReferenceDocumentReader.js'
import { SourceReader } from '../ports/SourceReader.js'
import * as EditionDraft from './EditionDraft.js'

type Input = {
  readonly actorId: UserId
  readonly editionId: DocumentEditionId
  readonly address: DocumentSectionAddress
}

export const execute = Effect.fn('Sources.RemoveUnitCommand.execute')(function* (input: Input) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const eliBuildReader = yield* EliBuildReader
  const eliBuildRepository = yield* EliBuildRepository
  const referenceDocumentReader = yield* ReferenceDocumentReader
  const editionRepository = yield* EditionRepository
  const sourceReader = yield* SourceReader

  return yield* transaction.run(
    staffChanges.perform(
      input.actorId,
      sourcesManagePermission,
      Effect.gen(function* () {
        const id = input.editionId

        yield* EditionDraft.lockDraft(id)

        const sections = yield* referenceDocumentReader.siblingOrderedEditionSections(id)
        const root = sections.find(row => row.address === input.address)

        if (root === undefined) {
          return yield* new SourceConflict()
        }

        const branch = new Set(documentTree(sections).unitWithDescendants(root))

        const kept = sections.filter(row => !branch.has(row))
        const removed = new Set([...branch].map(row => row.address))

        yield* EditionDraft.requireRelocationSources(id, kept)
        yield* eliBuildRepository.updateWarnings(
          yield* BuildWarningRules.followUnitRemoval(
            yield* eliBuildReader.editionWarnings(id),
            removed,
          ),
        )

        const dangling = (yield* sourceReader.editionRelocations(id)).filter(row =>
          removed.has(row.toAddress),
        )

        yield* Effect.forEach(dangling, row =>
          editionRepository.removeRelocation(id, row.fromAddress),
        )
        yield* editionRepository.replaceSections(id, positionSections(inDocumentOrder(kept)))

        return { id }
      }),
      () => ({ operation: removeUnitOperation, resourceId: input.editionId }),
    ),
  )
})
