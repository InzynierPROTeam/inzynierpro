import type { ProcessStageDateId } from '@inzpro/domain/modules/qualification-process/process-stage'
import { Context, DateTime, Effect, Layer, Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { StageDateEntry, StageDateScopeKey } from '../domain/ManagedProcess.js'
import * as StageDatePolicy from '../domain/StageDatePolicy.js'
import { ProcessEditingRepository } from './ports/ProcessEditingRepository.js'
import { ChamberRecordNotFound } from './QualificationApplicationErrors.js'

export class StageDateEditing extends Context.Service<
  StageDateEditing,
  {
    readonly save: (
      scope: StageDateScopeKey,
      entry: StageDateEntry,
    ) => Effect.Effect<ProcessStageDateId, ChamberRecordNotFound | InfrastructureError>
  }
>()('backend/qualifications/StageDateEditing') {
  static readonly layer = Layer.effect(
    StageDateEditing,
    Effect.gen(function* () {
      const processEditingRepository = yield* ProcessEditingRepository

      return StageDateEditing.of({
        save: Effect.fn('Qualifications.StageDateEditing.save')(function* (scope, entry) {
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

            return yield* processEditingRepository.createDate(scope, entry, changedAt, now)
          }

          const changedAt = StageDatePolicy.changesStageDate(current.value, entry)
            ? Option.some(now)
            : current.value.changedAt

          yield* processEditingRepository.saveDate(current.value.id, entry, changedAt, now)

          return current.value.id
        }),
      })
    }),
  )
}
