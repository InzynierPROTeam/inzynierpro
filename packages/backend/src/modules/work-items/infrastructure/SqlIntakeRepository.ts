import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { IntakeRepository } from '../application/IntakeRepository.js'
import { makeIntakeStatements } from './IntakeStatements.js'

export const layer = Layer.effect(
  IntakeRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeIntakeStatements(sql)

    return IntakeRepository.of({
      identity: Effect.fn('IntakeRepository.identity')(function* ({ kind, revisionId }) {
        const { id } = yield* statements.findQuestionIdentity({ kind, revisionId })

        return { type: kind, id }
      }, InfrastructureError.wrap('IntakeRepository')),
      lockIdentity: Effect.fn('IntakeRepository.lockIdentity')(({ id }) =>
        statements.lockIdentity(id).pipe(InfrastructureError.wrap('IntakeRepository')),
      ),
      latest: Effect.fn('IntakeRepository.latest')(({ id, type }) =>
        statements
          .lockLatestIssue({ type, targetId: id })
          .pipe(InfrastructureError.wrap('IntakeRepository')),
      ),
      create: Effect.fn('IntakeRepository.create')(function* ({ kind, priority }, previousId) {
        const item = yield* statements.addItem({ kind, priority, previousId })

        return item.id
      }, InfrastructureError.wrap('IntakeRepository')),
      target: Effect.fn('IntakeRepository.target')((itemId, { type, id }) =>
        statements
          .addTarget({ itemId, type, targetId: id })
          .pipe(InfrastructureError.wrap('IntakeRepository')),
      ),
      addSource: Effect.fn('IntakeRepository.addSource')((itemId, { type, id }, pathId) =>
        statements
          .addSource({ itemId, type, sourceId: id, pathId })
          .pipe(InfrastructureError.wrap('IntakeRepository')),
      ),
    })
  }),
)
