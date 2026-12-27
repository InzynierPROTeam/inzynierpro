import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { createPathOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { PathAlreadyCatalogued, PathCatalogueEntryMissing } from '../domain/PathCatalogueErrors.js'
import type { NewCataloguePath } from '../domain/PathCatalogueModel.js'
import { PathCatalogueRepository } from './ports/PathCatalogueRepository.js'

type Input = {
  readonly actorId: UserId
  readonly path: NewCataloguePath
}

export const execute = Effect.fn('Qualifications.CreatePathCommand.execute')(function* (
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
        if (!(yield* pathCatalogueRepository.hasParts(input.path))) {
          return yield* new PathCatalogueEntryMissing()
        }

        const id = yield* pathCatalogueRepository.createPath(input.path)

        if (Option.isNone(id)) {
          return yield* new PathAlreadyCatalogued()
        }

        return { id: id.value }
      }),
      ({ id }) => ({ operation: createPathOperation, resourceId: id }),
    ),
  )
})
