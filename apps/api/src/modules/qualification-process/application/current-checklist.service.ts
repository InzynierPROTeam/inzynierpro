import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Option } from 'effect'
import type { UserQualificationPath } from '~api/modules/preparation/domain/preparation.model.js'
import type {
  ChecklistHeader,
  QualificationChecklist,
} from '~api/modules/qualification-process/domain/checklist.model.js'
import {
  carriedOverTicks,
  checklistEntries,
  currentChecklist,
  nextChecklistSequence,
} from '~api/modules/qualification-process/domain/checklist.rules.js'

import { QualificationChecklistReader } from './qualification-checklist.reader.js'
import { QualificationChecklistRepository } from './qualification-checklist.repository.js'

export const openCurrentChecklist = Effect.fn('QualificationProcess.openCurrentChecklist')(
  function* (userId: UserId, pathId: QualificationPathId, assignment: UserQualificationPath) {
    const qualificationChecklistReader = yield* QualificationChecklistReader
    const qualificationChecklistRepository = yield* QualificationChecklistRepository
    const latest = yield* qualificationChecklistReader.latestChecklist(userId, pathId)
    const current = currentChecklist(latest, assignment.goal.examSessionId)

    if (Option.isSome(current)) {
      return current.value
    }

    const checklist = yield* qualificationChecklistRepository.createChecklist(userId, pathId, {
      sequence: nextChecklistSequence(latest),
      examSessionId: assignment.goal.examSessionId,
      createdAt: yield* DateTime.now,
    })

    if (Option.isSome(latest)) {
      const items = yield* qualificationChecklistReader.items(assignment.generalChamberId)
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

export const readCurrentChecklist = Effect.fn('QualificationProcess.readCurrentChecklist')(
  function* (checklist: ChecklistHeader, assignment: UserQualificationPath) {
    const qualificationChecklistReader = yield* QualificationChecklistReader
    const items = yield* qualificationChecklistReader.items(assignment.generalChamberId)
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
