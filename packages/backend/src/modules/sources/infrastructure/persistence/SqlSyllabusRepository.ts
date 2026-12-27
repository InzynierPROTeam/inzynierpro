import { Array, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { SyllabusRepository } from '../../application/ports/SyllabusRepository.js'
import { makeSyllabusWriteStatements } from './SyllabusWriteStatements.js'

export const layer = Layer.effect(
  SyllabusRepository,
  Effect.gen(function* () {
    const statements = makeSyllabusWriteStatements(yield* SqlClient.SqlClient)
    const wrap = InfrastructureError.wrap('SyllabusRepository')

    return SyllabusRepository.of({
      createSeries: Effect.fn('Sources.SqlSyllabusRepository.createSeries')(function* (input) {
        return yield* statements.createSeries(input)
      }, wrap),
      createEdition: Effect.fn('Sources.SqlSyllabusRepository.createEdition')(function* ({
        sessionIds,
        ...edition
      }) {
        const created = yield* statements.createEdition(edition)

        if (Option.isSome(created) && Array.isReadonlyArrayNonEmpty(sessionIds)) {
          yield* statements.addSessions(
            Array.map(sessionIds, examSessionId => ({
              editionId: created.value.id,
              examSessionId,
            })),
          )
        }

        return created
      }, wrap),
      recordReading: Effect.fn('Sources.SqlSyllabusRepository.recordReading')(function* (
        editionId,
        unreadableRows,
      ) {
        yield* statements.recordReading({ editionId, unreadableRows })
      }, wrap),
      confirm: Effect.fn('Sources.SqlSyllabusRepository.confirm')(function* (
        interpretationId,
        actorId,
      ) {
        yield* statements.confirm({ interpretationId, actorId: Option.some(actorId) })
      }, wrap),
      lockEdition: Effect.fn('Sources.SqlSyllabusRepository.lockEdition')(function* (id) {
        return Option.isSome(yield* statements.lockEdition(id))
      }, wrap),
      addInterpretation: Effect.fn('Sources.SqlSyllabusRepository.addInterpretation')(function* ({
        items,
        ...interpretation
      }) {
        const { id } = yield* statements.createInterpretation({
          ...interpretation,
          authorId: Option.some(interpretation.authorId),
        })

        if (!Array.isReadonlyArrayNonEmpty(items)) {
          return { id }
        }

        yield* statements.addItems(
          Array.map(items, ({ paths: _paths, ...item }, index) => ({
            ...item,
            interpretationId: id,
            position: index + 1,
          })),
        )

        const paths = items.flatMap((item, index) =>
          item.paths.map(path => ({
            interpretationId: id,
            position: index + 1,
            qualificationPathId: path.pathId,
            depth: path.depth,
          })),
        )

        if (Array.isReadonlyArrayNonEmpty(paths)) {
          yield* statements.addItemPaths(paths)
        }

        return { id }
      }, wrap),
    })
  }),
)
