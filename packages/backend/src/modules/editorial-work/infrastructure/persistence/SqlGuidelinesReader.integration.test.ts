import { expect } from '@effect/vitest'
import { PageLimit } from '@inzpro/domain/common/pagination'
import { GuidelinesVersionNumber } from '@inzpro/domain/modules/guidelines/guidelines'
import { Effect, Option } from 'effect'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'

import { GuidelinesReader } from '../../application/ports/GuidelinesReader.js'
import * as SqlGuidelinesReader from './SqlGuidelinesReader.js'

const versionsSavedMeanwhile = 1000

integration('SqlGuidelinesReader', shared => {
  shared.layer(onTestDatabase(SqlGuidelinesReader.layer))(it => {
    it.effect('pages the history from the newest and finds nothing beyond it', () =>
      Effect.gen(function* () {
        const guidelinesReader = yield* GuidelinesReader
        const latest = Option.getOrThrow(yield* guidelinesReader.findLatest('faq'))
        const page = yield* guidelinesReader.findPage('faq', { limit: PageLimit.make(1) })
        const beyond = GuidelinesVersionNumber.make(latest.number + versionsSavedMeanwhile)

        expect(page.data.map(version => version.number)[0]).toBeGreaterThanOrEqual(latest.number)
        expect(page.meta.total).toBeGreaterThanOrEqual(latest.number)
        expect(yield* guidelinesReader.find({ kind: 'faq', number: beyond })).toEqual(Option.none())
      }),
    )
  })
})
