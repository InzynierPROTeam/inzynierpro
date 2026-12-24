import { expect } from '@effect/vitest'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { overlap } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'

import { QualificationPathRepository } from '../../application/ports/QualificationPathRepository.js'
import * as Qualifications from '../../layers.js'

const pathId = QualificationPathId.make('10000000-0000-7000-8000-000000000003')

integration('SqlQualificationPathRepository', shared => {
  shared.layer(onTestDatabase(Qualifications.adapters))(it => {
    it.effect('makes an exclusive lock of a path and its shared locks wait for each other', () =>
      Effect.gen(function* () {
        const qualificationPathRepository = yield* QualificationPathRepository

        const sharedFirst = yield* overlap(
          qualificationPathRepository.lockShared(pathId),
          qualificationPathRepository.lockExclusive(pathId),
        )

        const exclusiveFirst = yield* overlap(
          qualificationPathRepository.lockExclusive(pathId),
          qualificationPathRepository.lockShared(pathId),
        )

        expect([sharedFirst, exclusiveFirst]).toEqual([
          [undefined, undefined],
          [undefined, undefined],
        ])
      }),
    )
  })
})
