import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { toQualificationProcessWriteError } from '~api/modules/qualification-process/application/errors.js'
import { QualificationChecklistRepository } from '~api/modules/qualification-process/application/qualification-checklist.repository.js'

import { makeQualificationChecklistStatements } from './qualification-checklist.statements.postgres.js'

export const QualificationChecklistRepositoryLive = Layer.effect(
  QualificationChecklistRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeQualificationChecklistStatements(sql)

    return QualificationChecklistRepository.of({
      createChecklist: Effect.fn('QualificationChecklistRepository.createChecklist')(function* (
        userId,
        pathId,
        checklist,
      ) {
        const { id } = yield* statements.addChecklist({
          userId,
          qualificationPathId: pathId,
          ...checklist,
        })

        return { id, ...checklist }
      }, toQualificationProcessWriteError),
      recordMark: Effect.fn('QualificationChecklistRepository.recordMark')(function* (
        userId,
        pathId,
        mark,
      ) {
        yield* statements.addMark({ userId, qualificationPathId: pathId, ...mark })
      }, toQualificationProcessWriteError),
      resetPath: Effect.fn('QualificationChecklistRepository.resetPath')(function* (
        userId,
        pathId,
      ) {
        yield* statements.deleteMarks({ userId, pathId })
        yield* statements.deleteChecklists({ userId, pathId })
      }, toQualificationProcessWriteError),
    })
  }),
)
