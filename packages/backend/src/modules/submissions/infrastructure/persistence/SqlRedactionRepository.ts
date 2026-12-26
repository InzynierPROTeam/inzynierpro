import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { RedactionRepository } from '../../application/ports/RedactionRepository.js'
import { makeRedactedTextStatements, makeRedactionStatements } from './RedactionStatements.js'

export const layer = Layer.effect(
  RedactionRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const redactions = makeRedactionStatements(sql)
    const textOf = makeRedactedTextStatements(sql)

    return RedactionRepository.of({
      redact: Effect.fn('Submissions.SqlRedactionRepository.redact')(function* (redaction) {
        const { submission, itemId, position, field, replacement } = redaction
        const text = textOf(submission.type, redaction)
        const source = { sourceId: submission.id, position }
        const found = yield* text.lockOriginal(source)

        if (Option.isNone(found)) {
          return Option.none()
        }

        const { id } = yield* redactions.add({
          ...source,
          itemId,
          type: submission.type,
          field,
          original: found.value.original,
          actorId: Option.some(redaction.actorId),
          expiresAt: redaction.expiresAt,
        })

        yield* text.redact({ ...source, replacement })

        return Option.some(id)
      }, InfrastructureError.wrap('RedactionRepository')),
      restore: Effect.fn('Submissions.SqlRedactionRepository.restore')(function* (itemId, id, now) {
        const found = yield* redactions.find({ id, itemId, now })

        if (Option.isNone(found)) {
          return Option.none()
        }

        yield* textOf(found.value.type, found.value).lockSource(found.value)

        const removed = yield* redactions.remove({ id, itemId, now })

        if (Option.isNone(removed)) {
          return Option.none()
        }

        const { type, sourceId, position, field, original } = removed.value

        const restored = yield* textOf(type, { field }).restore({ sourceId, position, original })

        return restored.length ? Option.some({ field, position, sourceId }) : Option.none()
      }, InfrastructureError.wrap('RedactionRepository')),
      move: Effect.fn('Submissions.SqlRedactionRepository.move')(function* (from, to, submission) {
        yield* redactions.move({ from, to, sourceId: submission.id, type: submission.type })
      }, InfrastructureError.wrap('RedactionRepository')),
      moveAll: Effect.fn('Submissions.SqlRedactionRepository.moveAll')(function* (from, to) {
        yield* redactions.moveAll({ from, to })
      }, InfrastructureError.wrap('RedactionRepository')),
      purgeByAuthor: Effect.fn('Submissions.SqlRedactionRepository.purgeByAuthor')(function* (
        userId,
      ) {
        yield* redactions.purgeByAuthor(userId)
      }, InfrastructureError.wrap('RedactionRepository')),
      purgeExpired: Effect.fn('Submissions.SqlRedactionRepository.purgeExpired')(function* (now) {
        yield* redactions.purgeExpired(now)
      }, InfrastructureError.wrap('RedactionRepository')),
    })
  }),
)
