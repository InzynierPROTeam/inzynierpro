import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { SpecializationId } from '@inzpro/domain/modules/qualification-paths/specialization'
import { editSpecializationOperation } from '@inzpro/domain/modules/staff/staff-activity'
import type { Option } from 'effect'
import { Effect } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { PathCatalogueEntryMissing } from '../domain/PathCatalogueErrors.js'
import { PathCatalogueRepository } from './ports/PathCatalogueRepository.js'

type Input = {
  readonly actorId: UserId
  readonly specializationId: SpecializationId
  readonly name: string
  readonly description: Option.Option<string>
}

export const execute = Effect.fn('Qualifications.EditSpecializationCommand.execute')(function* (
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
        if (
          !(yield* pathCatalogueRepository.editSpecialization(input.specializationId, {
            name: input.name,
            description: input.description,
          }))
        ) {
          return yield* new PathCatalogueEntryMissing()
        }
      }),
      () => ({ operation: editSpecializationOperation, resourceId: input.specializationId }),
    ),
  )
})
