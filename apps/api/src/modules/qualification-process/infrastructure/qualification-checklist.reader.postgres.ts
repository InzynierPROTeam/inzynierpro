import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapCursorPage } from '~api/lib/cursor-pagination.js'
import { toQualificationProcessReadError } from '~api/modules/qualification-process/application/errors.js'
import { QualificationChecklistReader } from '~api/modules/qualification-process/application/qualification-checklist.reader.js'
import type { ArchivedChecklistHeader } from '~api/modules/qualification-process/domain/checklist.model.js'

import {
  type archivedChecklist,
  makeQualificationChecklistStatements,
} from './qualification-checklist.statements.postgres.js'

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

export const QualificationChecklistReaderLive = Layer.effect(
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
      }, toQualificationProcessReadError),
      items: Effect.fn('QualificationChecklistReader.items')(function* (generalChamberId) {
        return yield* statements.findItems(generalChamberId)
      }, toQualificationProcessReadError),
      ticks: Effect.fn('QualificationChecklistReader.ticks')(function* (checklistIds) {
        if (checklistIds.length === 0) {
          return []
        }

        return yield* statements.findTicks(checklistIds)
      }, toQualificationProcessReadError),
      archivedChecklists: Effect.fn('QualificationChecklistReader.archivedChecklists')(function* (
        userId,
        pathId,
        current,
        req,
      ) {
        const page = yield* statements.paginateArchived({ userId, pathId, currentId: current }, req)

        return mapCursorPage(page, archivedChecklistFromRow)
      }, toQualificationProcessReadError),
    })
  }),
)
