import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { createQualificationScopeOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { CatalogueCodeTaken } from '../domain/PathCatalogueErrors.js'
import type { NewCatalogueEntry } from '../domain/PathCatalogueModel.js'
import { PathCatalogueRepository } from './ports/PathCatalogueRepository.js'

type Input = {
  readonly actorId: UserId
  readonly entry: NewCatalogueEntry
}

export const execute = Effect.fn('Qualifications.CreateQualificationScopeCommand.execute')(
  function* (input: Input) {
    const transaction = yield* Transaction
    const staffChanges = yield* StaffChanges
    const pathCatalogueRepository = yield* PathCatalogueRepository

    return yield* transaction.run(
      staffChanges.perform(
        input.actorId,
        sourcesManagePermission,
        Effect.gen(function* () {
          const id = yield* pathCatalogueRepository.createScope(input.entry)

          if (Option.isNone(id)) {
            return yield* new CatalogueCodeTaken()
          }

          return { id: id.value }
        }),
        ({ id }) => ({ operation: createQualificationScopeOperation, resourceId: id }),
      ),
    )
  },
)
