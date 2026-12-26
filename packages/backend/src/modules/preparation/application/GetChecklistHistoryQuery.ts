import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { OfficialProcess } from '~backend/modules/qualifications/public.js'
import {
  type CursorPageRequest,
  mapCursorPage,
} from '~backend/runtime/database/CursorPagination.js'

import * as ChecklistPolicy from '../domain/ChecklistPolicy.js'
import type { QualificationChecklist } from '../domain/QualificationChecklist.js'
import { ChecklistReader } from './ports/ChecklistReader.js'
import { PreparationAccess } from './PreparationAccess.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly page: CursorPageRequest
}

export const execute = Effect.fn('Preparation.GetChecklistHistoryQuery.execute')(function* ({
  userId,
  pathId,
  page,
}: Input) {
  const preparationAccess = yield* PreparationAccess
  const checklistReader = yield* ChecklistReader
  const officialProcess = yield* OfficialProcess
  const { goal, generalChamberId } = yield* preparationAccess.require(userId, pathId)
  const latest = yield* checklistReader.latest(userId, pathId)

  const current = Option.map(
    ChecklistPolicy.currentChecklist(latest, goal.examSessionId),
    checklist => checklist.id,
  )

  const archived = yield* checklistReader.archived(userId, pathId, current, page)
  const items = yield* officialProcess.checklistItems(generalChamberId)
  const ticks = yield* checklistReader.ticks(archived.data.map(checklist => checklist.id))

  return mapCursorPage(archived, (checklist): QualificationChecklist => ({
    id: checklist.id,
    examSession: checklist.examSession,
    createdAt: checklist.createdAt,
    entries: ChecklistPolicy.checklistEntries(
      items,
      ticks.filter(tick => tick.checklistId === checklist.id),
    ),
  }))
})
