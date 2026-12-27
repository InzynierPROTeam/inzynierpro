import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { createSpecializationOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { CatalogueCodeTaken, PathCatalogueEntryMissing } from '../domain/PathCatalogueErrors.js'
import type { NewSpecialization } from '../domain/PathCatalogueModel.js'
import { PathCatalogueRepository } from './ports/PathCatalogueRepository.js'

type Input = {
  readonly actorId: UserId
  readonly entry: NewSpecialization
}

export const execute = Effect.fn('Qualifications.CreateSpecializationCommand.execute')(function* (
  input: Input,
) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const pathCatalogueRepository = yield* PathCatalogueRepository

  return yield* transaction.run(
    staffChanges.perform(
      input.actorId,
      sourcesManagePermission,
      Effect.gen(function* () {
        if (!(yield* pathCatalogueRepository.hasChamber(input.entry.generalChamberId))) {
          return yield* new PathCatalogueEntryMissing()
        }

        const id = yield* pathCatalogueRepository.createSpecialization(input.entry)

        if (Option.isNone(id)) {
          return yield* new CatalogueCodeTaken()
        }

        return { id: id.value }
      }),
      ({ id }) => ({ operation: createSpecializationOperation, resourceId: id }),
    ),
  )
})
