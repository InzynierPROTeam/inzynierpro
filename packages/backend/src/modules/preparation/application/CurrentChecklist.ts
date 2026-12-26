import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Option } from 'effect'
import { OfficialProcess } from '~backend/modules/qualifications/public.js'

import * as ChecklistPolicy from '../domain/ChecklistPolicy.js'
import type { UserQualificationPath } from '../domain/LearnerPath.js'
import { ChecklistReader } from './ports/ChecklistReader.js'
import { ChecklistRepository } from './ports/ChecklistRepository.js'

export const openCurrentChecklist = Effect.fnUntraced(function* (
  userId: UserId,
  pathId: QualificationPathId,
  path: UserQualificationPath,
) {
  const checklistReader = yield* ChecklistReader
  const checklistRepository = yield* ChecklistRepository
  const officialProcess = yield* OfficialProcess
  const latest = yield* checklistReader.latest(userId, pathId)
  const current = ChecklistPolicy.currentChecklist(latest, path.goal.examSessionId)
  const items = yield* officialProcess.checklistItems(path.generalChamberId)

  if (Option.isSome(current)) {
    const ticks = yield* checklistReader.ticks([current.value.id])

    return { checklist: current.value, items, ticks }
  }

  const checklist = yield* checklistRepository.add(userId, pathId, {
    sequence: ChecklistPolicy.nextChecklistSequence(latest),
    examSessionId: path.goal.examSessionId,
    createdAt: yield* DateTime.now,
  })

  if (Option.isNone(latest)) {
    return { checklist, items, ticks: [] }
  }

  const previousTicks = yield* checklistReader.ticks([latest.value.id])
  const carryingOver = yield* officialProcess.carryingOverItemIds(path.generalChamberId)

  const ticks = ChecklistPolicy.carriedOverTicks(carryingOver, previousTicks).map(tick => ({
    ...tick,
    checklistId: checklist.id,
  }))

  yield* checklistRepository.addMarks(
    userId,
    pathId,
    ticks.map(({ checklistId, itemId, tickedAt }) => ({
      checklistId,
      itemId,
      isTicked: true,
      changedAt: tickedAt,
    })),
  )

  return { checklist, items, ticks }
})
