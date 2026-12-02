import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { type CursorPageRequest, mapCursorPage } from '~api/lib/cursor-pagination.js'
import { requirePathAccess } from '~api/modules/preparation/application/path-access.policy.js'
import type { QualificationChecklist } from '~api/modules/qualification-process/domain/checklist.model.js'
import {
  checklistEntries,
  currentChecklist,
} from '~api/modules/qualification-process/domain/checklist.rules.js'

import { QualificationChecklistReader } from './qualification-checklist.reader.js'

export const getChecklistHistory = Effect.fn('QualificationProcess.getChecklistHistory')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  page: CursorPageRequest,
) {
  const assignment = yield* requirePathAccess(userId, pathId)
  const qualificationChecklistReader = yield* QualificationChecklistReader
  const latest = yield* qualificationChecklistReader.latestChecklist(userId, pathId)

  const current = Option.map(
    currentChecklist(latest, assignment.goal.examSessionId),
    checklist => checklist.id,
  )

  const archived = yield* qualificationChecklistReader.archivedChecklists(
    userId,
    pathId,
    current,
    page,
  )

  const items = yield* qualificationChecklistReader.items(assignment.generalChamberId)

  const ticks = yield* qualificationChecklistReader.ticks(
    archived.data.map(checklist => checklist.id),
  )

  return mapCursorPage(archived, (checklist): QualificationChecklist => ({
    id: checklist.id,
    examSession: checklist.examSession,
    createdAt: checklist.createdAt,
    entries: checklistEntries(
      items,
      ticks.filter(tick => tick.checklistId === checklist.id),
    ),
  }))
})
