import { describe, expect, it } from '@effect/vitest'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Layer, Option } from 'effect'
import { NotificationDelivery } from '~backend/modules/notifications/public.js'
import { LearnerPaths } from '~backend/modules/preparation/public.js'
import { QualificationPaths } from '~backend/modules/qualifications/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

import { MaterialUpdateRunId } from '../domain/MaterialUpdate.js'
import { MaterialUpdateReader } from './ports/MaterialUpdateReader.js'
import { MaterialUpdateRepository } from './ports/MaterialUpdateRepository.js'
import * as RunMaterialUpdatesCommand from './RunMaterialUpdatesCommand.js'

const runId = MaterialUpdateRunId.make('0190a000-0000-7000-8000-000000000001')

const pathId = (number: number) =>
  QualificationPathId.make(`0190a000-0000-7000-8000-${String(number).padStart(12, '0')}`)

const paths = Array.from({ length: 101 }, (_, index) => pathId(index + 1))

describe('RunMaterialUpdatesCommand', () => {
  it.effect('collects every page of paths, each path in its own transaction', () => {
    const { entries, note, transaction } = makeJournal()

    const layer = Layer.mergeAll(
      transaction,
      Layer.mock(QualificationPaths)({
        page: (after, size) =>
          Effect.succeed(
            paths.slice(
              Option.match(after, { onNone: () => 0, onSome: id => paths.indexOf(id) + 1 }),
              Option.match(after, { onNone: () => 0, onSome: id => paths.indexOf(id) + 1 }) + size,
            ),
          ),
      }),
      Layer.mock(MaterialUpdateRepository)({
        start: id => note(id).pipe(Effect.as(Option.none())),
      }),
      Layer.mock(MaterialUpdateReader)({}),
      Layer.mock(LearnerPaths)({}),
      Layer.mock(NotificationDelivery)({}),
    )

    return Effect.gen(function* () {
      yield* RunMaterialUpdatesCommand.execute(runId)

      expect(entries).toEqual(paths.flatMap(id => ['begin', id, 'commit']))
    }).pipe(Effect.provide(layer))
  })
})
