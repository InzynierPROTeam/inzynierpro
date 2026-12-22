import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapCursorPage } from '~backend/database/CursorPagination.js'
import { QualificationChecklistReader } from '~backend/modules/qualification-process/application/QualificationChecklistReader.js'
import type { ArchivedChecklistHeader } from '~backend/modules/qualification-process/domain/ChecklistModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import {
  type archivedChecklist,
  makeQualificationChecklistStatements,
} from './QualificationChecklistStatements.js'

const archivedChecklistFromRow = (
  row: typeof archivedChecklist.Result.Type,
): ArchivedChecklistHeader => ({
  id: row.id,
  sequence: row.sequence,
  examSessionId: row.examSessionId,
  createdAt: row.createdAt,
  examSession: {
    id: row.examSessionId,
    name: row.sessionName,
    writtenAt: row.writtenAt,
    isConfirmed: row.sessionIsConfirmed,
  },
})

export const layer = Layer.effect(
  QualificationChecklistReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeQualificationChecklistStatements(sql)

    return QualificationChecklistReader.of({
      latestChecklist: Effect.fn('QualificationChecklistReader.latestChecklist')(function* (
        userId,
        pathId,
      ) {
        return yield* statements.findLatestChecklist({ userId, pathId })
      }, InfrastructureError.wrap('QualificationChecklistReader')),
      items: Effect.fn('QualificationChecklistReader.items')(function* (generalChamberId) {
        return yield* statements.findItems(generalChamberId)
      }, InfrastructureError.wrap('QualificationChecklistReader')),
      ticks: Effect.fn('QualificationChecklistReader.ticks')(function* (checklistIds) {
        if (checklistIds.length === 0) {
          return []
        }

        return yield* statements.findTicks(checklistIds)
      }, InfrastructureError.wrap('QualificationChecklistReader')),
      archivedChecklists: Effect.fn('QualificationChecklistReader.archivedChecklists')(function* (
        userId,
        pathId,
        current,
        req,
      ) {
        const page = yield* statements.paginateArchived({ userId, pathId, currentId: current }, req)

        return mapCursorPage(page, archivedChecklistFromRow)
      }, InfrastructureError.wrap('QualificationChecklistReader')),
    })
  }),
)
