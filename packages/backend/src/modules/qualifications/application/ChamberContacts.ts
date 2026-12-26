import type { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, Effect, Layer, Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { ChambersContacts } from '../domain/ChamberContact.js'
import { ChamberContactReader } from './ports/ChamberContactReader.js'

export class ChamberContacts extends Context.Service<
  ChamberContacts,
  {
    readonly forPath: (
      pathId: QualificationPathId,
      districtChamberId: Option.Option<DistrictChamberId>,
    ) => Effect.Effect<ChambersContacts, InfrastructureError>
  }
>()('backend/qualifications/ChamberContacts') {
  static readonly layer = Layer.effect(
    ChamberContacts,
    Effect.gen(function* () {
      const chamberContactReader = yield* ChamberContactReader

      return ChamberContacts.of({
        forPath: Effect.fn('Qualifications.ChamberContacts.forPath')((pathId, districtChamberId) =>
          Effect.all(
            {
              generalChamber: chamberContactReader.generalForPath(pathId),
              districtChamber: Option.match(districtChamberId, {
                onNone: () => Effect.succeedNone,
                onSome: id => chamberContactReader.district(id).pipe(Effect.asSome),
              }),
            },
            { concurrency: 'unbounded' },
          ),
        ),
      })
    }),
  )
}
