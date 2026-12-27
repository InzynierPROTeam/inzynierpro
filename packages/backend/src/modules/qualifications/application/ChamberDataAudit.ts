import { Context, DateTime, Effect, Layer } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { ChamberDataProblem } from '../domain/ChamberData.js'
import * as ChamberDataPolicy from '../domain/ChamberDataPolicy.js'
import { ChamberDataReader } from './ports/ChamberDataReader.js'

export class ChamberDataAudit extends Context.Service<
  ChamberDataAudit,
  {
    readonly problems: Effect.Effect<ReadonlyArray<ChamberDataProblem>, InfrastructureError>
  }
>()('backend/qualifications/ChamberDataAudit') {
  static readonly layer = Layer.effect(
    ChamberDataAudit,
    Effect.gen(function* () {
      const chamberDataReader = yield* ChamberDataReader

      const problems = Effect.gen(function* () {
        const now = yield* DateTime.now

        return ChamberDataPolicy.chamberDataProblems(yield* chamberDataReader.facts(now), now)
      }).pipe(Effect.withSpan('Qualifications.ChamberDataAudit.problems'))

      return ChamberDataAudit.of({ problems })
    }),
  )
}
