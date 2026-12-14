import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { toSubmissionsWriteError } from '~api/modules/submissions/application/errors.js'

import { IntakeRepository } from '../application/intake.repository.js'
import { makeIntakeStatements } from './intake.statements.postgres.js'

export const IntakeRepositoryLive = Layer.effect(
  IntakeRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeIntakeStatements(sql)

    return IntakeRepository.of({
      identity: Effect.fn('IntakeRepository.identity')(function* ({ kind, revisionId }) {
        const { id } = yield* statements.findQuestionIdentity({ kind, revisionId })

        return { type: kind, id }
      }, toSubmissionsWriteError),
      lockIdentity: Effect.fn('IntakeRepository.lockIdentity')(({ id }) =>
        statements.lockIdentity(id).pipe(toSubmissionsWriteError),
      ),
      latest: Effect.fn('IntakeRepository.latest')(({ id, type }) =>
        statements.lockLatestIssue({ type, targetId: id }).pipe(toSubmissionsWriteError),
      ),
      create: Effect.fn('IntakeRepository.create')(function* ({ kind, priority }, previousId) {
        const item = yield* statements.addItem({ kind, priority, previousId })

        return item.id
      }, toSubmissionsWriteError),
      target: Effect.fn('IntakeRepository.target')((itemId, { type, id }) =>
        statements.addTarget({ itemId, type, targetId: id }).pipe(toSubmissionsWriteError),
      ),
      addSource: Effect.fn('IntakeRepository.addSource')((itemId, { type, id }, pathId) =>
        statements.addSource({ itemId, type, sourceId: id, pathId }).pipe(toSubmissionsWriteError),
      ),
    })
  }),
)
