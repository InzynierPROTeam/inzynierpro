import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { RedactionRepository } from '../application/RedactionRepository.js'
import {
  makeRedactedTextStatements,
  makeRedactionStatements,
  redactionTarget,
} from './RedactionStatements.js'

export const layer = Layer.effect(
  RedactionRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const redactions = makeRedactionStatements(sql)

    return RedactionRepository.of({
      redact: Effect.fn('RedactionRepository.redact')(function* (
        actor,
        item,
        source,
        input,
        expiry,
        replacement,
      ) {
        const target = redactionTarget(source.type, input)

        if (Option.isNone(target)) {
          return Option.none()
        }

        const text = makeRedactedTextStatements(sql, target.value)
        const found = yield* text.findOriginal(input)

        if (Option.isNone(found)) {
          return Option.none()
        }

        const { id } = yield* redactions.add({
          itemId: item,
          type: source.type,
          sourceId: input.sourceId,
          position: input.position,
          field: input.field,
          original: found.value.original,
          actorId: Option.some(actor),
          expiresAt: expiry,
        })

        yield* text.redact({ ...input, replacement })

        return Option.some(id)
      }, InfrastructureError.wrap('RedactionRepository')),
      transferAll: Effect.fn('RedactionRepository.transferAll')((from, to) =>
        redactions.transferAll({ from, to }).pipe(InfrastructureError.wrap('RedactionRepository')),
      ),
      transfer: Effect.fn('RedactionRepository.transfer')((from, to, source) =>
        redactions
          .transfer({ from, to, sourceId: source.id, type: source.type })
          .pipe(InfrastructureError.wrap('RedactionRepository')),
      ),
      restore: Effect.fn('RedactionRepository.restore')(function* (item, id, now) {
        const removed = yield* redactions.remove({ id, itemId: item, now })

        if (Option.isNone(removed)) {
          return Option.none()
        }

        const { type, sourceId, position, field, original } = removed.value
        const target = redactionTarget(type, { position, field })

        if (Option.isNone(target)) {
          return Option.none()
        }

        const restored = yield* makeRedactedTextStatements(sql, target.value).restore({
          sourceId,
          position,
          original,
        })

        return restored.length ? Option.some({ field, position, sourceId }) : Option.none()
      }, InfrastructureError.wrap('RedactionRepository')),
      purge: Effect.fn('RedactionRepository.purge')((id, now) =>
        redactions.purge({ id, now }).pipe(InfrastructureError.wrap('RedactionRepository')),
      ),
    })
  }),
)
