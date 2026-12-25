import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'
import { NotificationDelivery } from '~backend/modules/notifications/public.js'
import { LearnerPaths } from '~backend/modules/preparation/public.js'
import { QualificationPaths } from '~backend/modules/qualifications/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

import { MaterialUpdateReader } from '../application/ports/MaterialUpdateReader.js'
import { MaterialUpdateRepository } from '../application/ports/MaterialUpdateRepository.js'
import { MaterialUpdateRunId } from '../domain/MaterialUpdate.js'
import * as MaterialUpdateRunHandler from './MaterialUpdateRunHandler.js'

describe('MaterialUpdateRunHandler', () => {
  it.effect('collects the paths of the run it was given', () => {
    const { entries, note, transaction } = makeJournal()

    const layer = Layer.mergeAll(
      transaction,
      Layer.mock(QualificationPaths)({ page: () => note('page paths').pipe(Effect.as([])) }),
      Layer.mock(MaterialUpdateRepository)({}),
      Layer.mock(MaterialUpdateReader)({}),
      Layer.mock(LearnerPaths)({}),
      Layer.mock(NotificationDelivery)({}),
    )

    return Effect.gen(function* () {
      yield* MaterialUpdateRunHandler.handle({
        runId: MaterialUpdateRunId.make('0190a000-0000-7000-8000-000000000001'),
      })

      expect(entries).toEqual(['page paths'])
    }).pipe(Effect.provide(layer))
  })
})
