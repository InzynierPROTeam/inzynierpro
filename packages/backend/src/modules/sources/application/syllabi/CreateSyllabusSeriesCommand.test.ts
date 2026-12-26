import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'
import { QualificationDirectory } from '~backend/modules/qualifications/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

import { SyllabusConflict, SyllabusNotFound } from '../../domain/syllabi/SyllabusErrors.js'
import * as SourceUploadStubs from '../../testing/SourceUploadStubs.js'
import { chamberId, seriesId } from '../../testing/SyllabusSamples.js'
import { SyllabusRepository } from '../ports/SyllabusRepository.js'
import * as CreateSyllabusSeriesCommand from './CreateSyllabusSeriesCommand.js'

const { manager } = SourceUploadStubs

const creating = ({ known = true, taken = false } = {}) => {
  const journal = makeJournal()

  const services = Layer.mergeAll(
    journal.transaction,
    SourceUploadStubs.staffServices(journal),
    Layer.mock(QualificationDirectory, {
      chambers: Effect.succeed(known ? [{ id: chamberId, code: 'piib', shortName: 'PIIB' }] : []),
    }),
    Layer.mock(SyllabusRepository, {
      createSeries: () => (taken ? Effect.succeedNone : Effect.succeedSome({ id: seriesId })),
    }),
  )

  const create = CreateSyllabusSeriesCommand.execute({
    actorId: manager,
    generalChamberId: chamberId,
    kind: 'legal_acts',
    name: 'List',
  }).pipe(Effect.provide(services))

  return { journal, create }
}

describe('CreateSyllabusSeriesCommand', () => {
  it.effect('records who created the series', () => {
    const { journal, create } = creating()

    return Effect.gen(function* () {
      expect(yield* create).toEqual({ id: seriesId })
      expect(journal.entries).toContain(`activity create_syllabus_series ${seriesId}`)
    })
  })

  it.effect.each([
    { situation: 'an unknown chamber', given: { known: false }, error: new SyllabusNotFound() },
    {
      situation: 'a second series of a kind',
      given: { taken: true },
      error: new SyllabusConflict(),
    },
  ])('refuses $situation', ({ given, error }) => {
    const { journal, create } = creating(given)

    return Effect.gen(function* () {
      expect(yield* Effect.flip(create)).toEqual(error)
      expect(journal.entries.at(-1)).toBe('rollback')
    })
  })
})
