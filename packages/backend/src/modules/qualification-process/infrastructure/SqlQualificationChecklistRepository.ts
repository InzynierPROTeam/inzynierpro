import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { QualificationChecklistRepository } from '~backend/modules/qualification-process/application/QualificationChecklistRepository.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { makeQualificationChecklistStatements } from './QualificationChecklistStatements.js'

export const layer = Layer.effect(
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
      }, InfrastructureError.wrap('QualificationChecklistRepository')),
      recordMark: Effect.fn('QualificationChecklistRepository.recordMark')(function* (
        userId,
        pathId,
        mark,
      ) {
        yield* statements.addMark({ userId, qualificationPathId: pathId, ...mark })
      }, InfrastructureError.wrap('QualificationChecklistRepository')),
      resetPath: Effect.fn('QualificationChecklistRepository.resetPath')(function* (
        userId,
        pathId,
      ) {
        yield* statements.deleteMarks({ userId, pathId })
        yield* statements.deleteChecklists({ userId, pathId })
      }, InfrastructureError.wrap('QualificationChecklistRepository')),
    })
  }),
)
