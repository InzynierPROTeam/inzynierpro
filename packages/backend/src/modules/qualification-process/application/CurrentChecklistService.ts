import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, Layer, DateTime, Effect, Option } from 'effect'
import type { UserQualificationPath } from '~backend/modules/preparation/domain/PreparationModel.js'
import { OfficialProcess } from '~backend/modules/qualifications/public.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { ChecklistHeader, QualificationChecklist } from '../domain/ChecklistModel.js'
import {
  carriedOverTicks,
  checklistEntries,
  currentChecklist,
  nextChecklistSequence,
} from '../domain/ChecklistRules.js'
import { QualificationChecklistReader } from './QualificationChecklistReader.js'
import { QualificationChecklistRepository } from './QualificationChecklistRepository.js'

export class CurrentChecklistService extends Context.Service<
  CurrentChecklistService,
  {
    readonly openCurrentChecklist: (
      userId: UserId,
      pathId: QualificationPathId,
      assignment: UserQualificationPath,
    ) => Effect.Effect<ChecklistHeader, InfrastructureError>
    readonly readCurrentChecklist: (
      checklist: ChecklistHeader,
      assignment: UserQualificationPath,
    ) => Effect.Effect<QualificationChecklist, InfrastructureError>
  }
>()('api/modules/qualification-process/CurrentChecklistService') {
  static readonly layer = Layer.effect(
    CurrentChecklistService,
    Effect.gen(function* () {
      const qualificationChecklistReader = yield* QualificationChecklistReader
      const qualificationChecklistRepository = yield* QualificationChecklistRepository
      const officialProcess = yield* OfficialProcess

      const openCurrentChecklist = Effect.fn('CurrentChecklistService.openCurrentChecklist')(
        function* (userId: UserId, pathId: QualificationPathId, assignment: UserQualificationPath) {
          const latest = yield* qualificationChecklistReader.latestChecklist(userId, pathId)
          const current = currentChecklist(latest, assignment.goal.examSessionId)

          if (Option.isSome(current)) {
            return current.value
          }

          const checklist = yield* qualificationChecklistRepository.createChecklist(
            userId,
            pathId,
            {
              sequence: nextChecklistSequence(latest),
              examSessionId: assignment.goal.examSessionId,
              createdAt: yield* DateTime.now,
            },
          )

          if (Option.isSome(latest)) {
            const items = yield* officialProcess.checklistItems(assignment.generalChamberId)
            const previousTicks = yield* qualificationChecklistReader.ticks([latest.value.id])

            for (const tick of carriedOverTicks(items, previousTicks)) {
              yield* qualificationChecklistRepository.recordMark(userId, pathId, {
                checklistId: checklist.id,
                itemId: tick.itemId,
                isTicked: true,
                changedAt: tick.tickedAt,
              })
            }
          }

          return checklist
        },
      )

      const readCurrentChecklist = Effect.fn('CurrentChecklistService.readCurrentChecklist')(
        function* (checklist: ChecklistHeader, assignment: UserQualificationPath) {
          const items = yield* officialProcess.checklistItems(assignment.generalChamberId)
          const ticks = yield* qualificationChecklistReader.ticks([checklist.id])

          return {
            id: checklist.id,
            examSession: {
              id: assignment.goal.examSessionId,
              name: assignment.goal.sessionName,
              writtenAt: assignment.goal.writtenAt,
              isConfirmed: assignment.goal.sessionIsConfirmed,
            },
            createdAt: checklist.createdAt,
            entries: checklistEntries(items, ticks),
          } satisfies QualificationChecklist
        },
      )

      return CurrentChecklistService.of({ openCurrentChecklist, readCurrentChecklist })
    }),
  )
}
