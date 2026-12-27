import { expect } from '@effect/vitest'
import { Effect } from 'effect'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'

import { ManagedProcessReader } from '../../application/ports/ManagedProcessReader.js'
import * as process from '../../testing/ProcessStubs.js'
import * as SqlManagedProcessReader from './SqlManagedProcessReader.js'

integration('SqlManagedProcessReader', shared => {
  shared.layer(onTestDatabase(SqlManagedProcessReader.layer))(it => {
    it.effect('reads the stages of a chamber with their dates', () =>
      Effect.gen(function* () {
        const managedProcessReader = yield* ManagedProcessReader

        const { stages, dates } = yield* managedProcessReader.process(process.chamberId)

        expect(stages.length).toBeGreaterThan(0)
        expect(dates.every(date => stages.some(stage => stage.id === date.stageId))).toBe(true)
      }),
    )
  })
})
