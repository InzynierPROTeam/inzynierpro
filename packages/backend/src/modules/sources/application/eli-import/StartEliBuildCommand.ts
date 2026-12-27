import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  type EliInput,
  readEliIdentifier,
} from '@inzpro/domain/modules/learning-content/eli-identifier'
import { startEliBuildOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { normalizeAmendments } from '../../domain/eli-import/EliImportRules.js'
import type { EliAmendments } from '../../domain/EliBuildModel.js'
import * as EliBuildStart from './EliBuildStart.js'

type Input = {
  readonly actorId: UserId
  readonly identifier: EliInput
  readonly amendments: Option.Option<EliAmendments>
}

export const execute = Effect.fn('Sources.StartEliBuildCommand.execute')(function* (input: Input) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const identifier = readEliIdentifier(input.identifier)

  if (Option.isNone(identifier)) {
    return yield* new InfrastructureError({
      service: 'StartEliBuildCommand',
      cause: 'The decoded ELI input has no identifier',
    })
  }

  return yield* transaction.run(
    staffChanges.perform(
      input.actorId,
      sourcesManagePermission,
      EliBuildStart.startBuild({
        actorId: input.actorId,
        identifier: identifier.value,
        amendments: Option.map(input.amendments, normalizeAmendments),
      }),
      ({ id: resourceId }) => ({ operation: startEliBuildOperation, resourceId }),
    ),
  )
})
