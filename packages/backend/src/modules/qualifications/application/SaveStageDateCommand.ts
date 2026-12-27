import { chambersManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { saveStageDateOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { DateTime, Effect, Option } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import type { StageDateEntry, StageDateScopeKey } from '../domain/ManagedProcess.js'
import * as StageDatePolicy from '../domain/StageDatePolicy.js'
import { ProcessEditingRepository } from './ports/ProcessEditingRepository.js'
import { ChamberRecordNotFound } from './QualificationApplicationErrors.js'

type Input = {
  readonly actorId: UserId
  readonly scope: StageDateScopeKey
  readonly entry: StageDateEntry
}

export const execute = Effect.fn('Qualifications.SaveStageDateCommand.execute')(function* (
  input: Input,
) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const processEditingRepository = yield* ProcessEditingRepository

  return yield* transaction.run(
    staffChanges.perform(
      input.actorId,
      chambersManagePermission,
      Effect.gen(function* () {
        const { scope, entry } = input
        const chamber = yield* processEditingRepository.lockStageChamber(scope.stageId)

        const fits =
          Option.isSome(chamber) &&
          (yield* processEditingRepository.fitsScope(
            chamber.value,
            scope.examSessionId,
            scope.districtChamberId,
          ))

        if (!fits) {
          return yield* new ChamberRecordNotFound()
        }

        const now = yield* DateTime.now
        const current = yield* processEditingRepository.lockDate(scope)

        if (Option.isNone(current)) {
          const shared = Option.isSome(scope.districtChamberId)
            ? yield* processEditingRepository.lockDate({
                ...scope,
                districtChamberId: Option.none(),
              })
            : Option.none()

          const overridesShared = Option.exists(shared, date =>
            StageDatePolicy.changesStageDate(date, entry),
          )

          const changedAt = overridesShared ? Option.some(now) : Option.none()

          return {
            id: yield* processEditingRepository.createDate(scope, entry, changedAt, now),
          }
        }

        const changedAt = StageDatePolicy.changesStageDate(current.value, entry)
          ? Option.some(now)
          : current.value.changedAt

        yield* processEditingRepository.saveDate(current.value.id, entry, changedAt, now)

        return { id: current.value.id }
      }),
      ({ id }) => ({ operation: saveStageDateOperation, resourceId: id }),
    ),
  )
})
