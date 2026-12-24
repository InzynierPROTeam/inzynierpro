import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { type CursorPageRequest, mapCursorPage } from '~backend/database/CursorPagination.js'
import { requirePathAccess } from '~backend/modules/preparation/application/PathAccessPolicy.js'
import type { QualificationChecklist } from '~backend/modules/qualification-process/domain/ChecklistModel.js'
import {
  checklistEntries,
  currentChecklist,
} from '~backend/modules/qualification-process/domain/ChecklistRules.js'
import { OfficialProcess } from '~backend/modules/qualifications/public.js'

import { QualificationChecklistReader } from './QualificationChecklistReader.js'

export const getChecklistHistory = Effect.fn('QualificationProcess.getChecklistHistory')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  page: CursorPageRequest,
) {
  const assignment = yield* requirePathAccess(userId, pathId)
  const qualificationChecklistReader = yield* QualificationChecklistReader
  const officialProcess = yield* OfficialProcess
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

  const items = yield* officialProcess.checklistItems(assignment.generalChamberId)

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
