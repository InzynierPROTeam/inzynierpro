import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapCursorPage } from '~backend/runtime/database/CursorPagination.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { ChecklistReader } from '../../application/ports/ChecklistReader.js'
import type { ArchivedChecklistHeader } from '../../domain/QualificationChecklist.js'
import { type archivedChecklist, makeChecklistReadStatements } from './ChecklistReadStatements.js'

const archivedFromRow = (row: typeof archivedChecklist.Result.Type): ArchivedChecklistHeader => ({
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
  ChecklistReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeChecklistReadStatements(sql)
    const wrap = InfrastructureError.wrap('ChecklistReader')

    return ChecklistReader.of({
      latest: Effect.fn('Preparation.SqlChecklistReader.latest')(
        (userId, pathId) => statements.findLatestChecklist({ userId, pathId }),
        wrap,
      ),
      ticks: Effect.fn('Preparation.SqlChecklistReader.ticks')(function* (checklistIds) {
        return checklistIds.length === 0 ? [] : yield* statements.findTicks(checklistIds)
      }, wrap),
      archived: Effect.fn('Preparation.SqlChecklistReader.archived')(function* (
        userId,
        pathId,
        current,
        request,
      ) {
        const page = yield* statements.paginateArchived(
          { userId, pathId, currentId: current },
          request,
        )

        return mapCursorPage(page, archivedFromRow)
      }, wrap),
    })
  }),
)
