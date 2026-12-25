import { describe, expect, it } from '@effect/vitest'
import { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { Effect, Layer } from 'effect'
import { EditionReviewWork } from '~backend/modules/editorial-work/public.js'
import {
  EliImportLoading,
  EliImportStoring,
  EliUnavailable,
  SourceConflict,
} from '~backend/modules/sources/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

import * as BuildEliEditionCommand from './BuildEliEditionCommand.js'

const buildId = EliBuildId.make('0198a000-0000-7000-8000-000000000041')

const unavailable = new EliUnavailable({
  identifier: EliIdentifier.make('DU/2024/10'),
  cause: 'offline',
})

const building = (failing: 'load' | 'store') => {
  const journal = makeJournal()

  const services = Layer.mergeAll(
    journal.transaction,
    Layer.mock(EliImportLoading, {
      load: () =>
        failing === 'load'
          ? Effect.fail(unavailable)
          : // SAFETY: the store double does not read the loaded build.
            Effect.succeedSome({} as never),
    }),
    Layer.mock(EliImportStoring, {
      store: () => Effect.fail(new SourceConflict()),
      recordFailure: (id, error) => journal.note(`failure of ${id}: ${error._tag}`),
    }),
    Layer.mock(EditionReviewWork, {}),
  )

  return { journal, build: BuildEliEditionCommand.execute(buildId).pipe(Effect.provide(services)) }
}

describe('BuildEliEditionCommand', () => {
  it.effect.each([
    { failing: 'load' as const, tag: 'EliUnavailable', before: [] },
    { failing: 'store' as const, tag: 'SourceConflict', before: ['begin', 'rollback'] },
  ])(
    'records why a build failed to $failing, outside the transaction',
    ({ failing, tag, before }) => {
      const { journal, build } = building(failing)

      return Effect.gen(function* () {
        expect((yield* Effect.flip(build))._tag).toBe(tag)
        expect(journal.entries).toEqual([...before, `failure of ${buildId}: ${tag}`])
      })
    },
  )
})
