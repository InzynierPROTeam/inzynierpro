import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationScopeId } from '@inzpro/domain/modules/qualification-paths/qualification-scope'
import { editQualificationScopeOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { PathCatalogueEntryMissing } from '../domain/PathCatalogueErrors.js'
import { PathCatalogueRepository } from './ports/PathCatalogueRepository.js'

type Input = {
  readonly actorId: UserId
  readonly scopeId: QualificationScopeId
  readonly name: string
}

export const execute = Effect.fn('Qualifications.EditQualificationScopeCommand.execute')(function* (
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
        if (!(yield* pathCatalogueRepository.editScope(input.scopeId, input.name))) {
          return yield* new PathCatalogueEntryMissing()
        }
      }),
      () => ({ operation: editQualificationScopeOperation, resourceId: input.scopeId }),
    ),
  )
})
