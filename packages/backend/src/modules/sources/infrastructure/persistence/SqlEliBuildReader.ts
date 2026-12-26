import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { EliBuildReader } from '../../application/ports/EliBuildReader.js'
import { makeEliBuildReadStatements, toWarning } from './EliBuildReadStatements.js'

export const layer = Layer.effect(
  EliBuildReader,
  Effect.gen(function* () {
    const statements = makeEliBuildReadStatements(yield* SqlClient.SqlClient)

    const withReport = Effect.fnUntraced(function* (
      row: Effect.Success<ReturnType<typeof statements.find>>,
    ) {
      if (Option.isNone(row)) {
        return Option.none()
      }

      const { id, report } = row.value

      if (Option.isNone(report)) {
        return Option.some({ ...row.value, report: Option.none() })
      }

      const warnings = (yield* statements.warnings(id))
        .map(toWarning)
        .map(({ buildId: _buildId, index: _index, ...warning }) => warning)

      const changes = yield* statements.changes(id)

      return Option.some({
        ...row.value,
        report: Option.some({ ...report.value, warnings, changes }),
      })
    })

    const wrap = InfrastructureError.wrap('EliBuildReader')

    return EliBuildReader.of({
      find: Effect.fn('Sources.SqlEliBuildReader.find')(function* (id) {
        return yield* withReport(yield* statements.find(id))
      }, wrap),
      latest: Effect.fn('Sources.SqlEliBuildReader.latest')(function* (identifier, amendments) {
        return yield* withReport(yield* statements.latest({ identifier, amendments }))
      }, wrap),
      firstEditionBuild: Effect.fn('Sources.SqlEliBuildReader.firstEditionBuild')(function* (
        editionId,
      ) {
        return Option.map(yield* statements.firstEditionBuild(editionId), row => row.id)
      }, wrap),
      editionWarnings: Effect.fn('Sources.SqlEliBuildReader.editionWarnings')(function* (
        editionId,
      ) {
        return (yield* statements.editionWarnings(editionId)).map(toWarning)
      }, wrap),
      hasOpenWarning: Effect.fn('Sources.SqlEliBuildReader.hasOpenWarning')(function* (
        editionId,
        kind,
      ) {
        return Option.isSome(yield* statements.firstOpenWarning({ editionId, kind }))
      }, wrap),
    })
  }),
)
