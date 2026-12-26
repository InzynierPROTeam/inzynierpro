import { Array as Arr, Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { ChecklistRepository } from '../../application/ports/ChecklistRepository.js'
import { makeChecklistWriteStatements } from './ChecklistWriteStatements.js'

export const layer = Layer.effect(
  ChecklistRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeChecklistWriteStatements(sql)
    const wrap = InfrastructureError.wrap('ChecklistRepository')

    return ChecklistRepository.of({
      add: Effect.fn('Preparation.SqlChecklistRepository.add')(function* (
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
      }, wrap),
      addMarks: Effect.fn('Preparation.SqlChecklistRepository.addMarks')(function* (
        userId,
        pathId,
        marks,
      ) {
        const rows = marks.map(mark => ({ userId, qualificationPathId: pathId, ...mark }))

        if (Arr.isReadonlyArrayNonEmpty(rows)) {
          yield* statements.addMarks(rows)
        }
      }, wrap),
      resetPath: Effect.fn('Preparation.SqlChecklistRepository.resetPath')(function* (
        userId,
        pathId,
      ) {
        yield* statements.deleteMarks({ userId, pathId })
        yield* statements.deleteChecklists({ userId, pathId })
      }, wrap),
    })
  }),
)
