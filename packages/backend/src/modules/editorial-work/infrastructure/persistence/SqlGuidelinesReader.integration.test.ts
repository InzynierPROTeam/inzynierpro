import { expect } from '@effect/vitest'
import { PageLimit } from '@inzpro/domain/common/pagination'
import { GuidelinesVersionNumber } from '@inzpro/domain/modules/guidelines/guidelines'
import { Effect, Option } from 'effect'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'

import { GuidelinesReader } from '../../application/ports/GuidelinesReader.js'
import * as SqlGuidelinesReader from './SqlGuidelinesReader.js'

integration('SqlGuidelinesReader', shared => {
  shared.layer(onTestDatabase(SqlGuidelinesReader.layer))(it => {
    it.effect('pages the history from the newest and finds nothing beyond it', () =>
      Effect.gen(function* () {
        const guidelinesReader = yield* GuidelinesReader
        const latest = Option.getOrThrow(yield* guidelinesReader.findLatest)
        const page = yield* guidelinesReader.findPage({ limit: PageLimit.make(1) })
        const beyond = GuidelinesVersionNumber.make(latest.number + 1)

        expect(page.data.map(version => version.number)).toEqual([latest.number])
        expect(page.meta.total).toBe(latest.number)
        expect(yield* guidelinesReader.find(beyond)).toEqual(Option.none())
      }),
    )
  })
})
