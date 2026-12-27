import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { setPathPublicationOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { PathCatalogueEntryMissing } from '../domain/PathCatalogueErrors.js'
import { PathCatalogueRepository } from './ports/PathCatalogueRepository.js'

type Input = {
  readonly actorId: UserId
  readonly pathId: QualificationPathId
  readonly published: boolean
}

export const execute = Effect.fn('Qualifications.SetPathPublicationCommand.execute')(function* (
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
        if (!(yield* pathCatalogueRepository.setPublished(input.pathId, input.published))) {
          return yield* new PathCatalogueEntryMissing()
        }
      }),
      () => ({ operation: setPathPublicationOperation, resourceId: input.pathId }),
    ),
  )
})
