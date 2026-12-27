import { describe, expect, it } from '@effect/vitest'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { Effect, Layer, Option } from 'effect'
import {
  type DirectorySession,
  QualificationDirectory,
} from '~backend/modules/qualifications/public.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'
import { makeJournal } from '~backend/testing/Journal.js'

import {
  SyllabusConflict,
  SyllabusNotFound,
  SyllabusRefused,
} from '../../domain/syllabi/SyllabusErrors.js'
import { day, pdfAsset } from '../../testing/SourceSamples.js'
import * as SourceUploadStubs from '../../testing/SourceUploadStubs.js'
import {
  chamberId,
  sessionId,
  syllabusEditionId,
  syllabusEditionSample,
  syllabusSeriesSample,
} from '../../testing/SyllabusSamples.js'
import { SyllabusReader } from '../ports/SyllabusReader.js'
import { SyllabusRepository } from '../ports/SyllabusRepository.js'
import * as CreateSyllabusEditionCommand from './CreateSyllabusEditionCommand.js'

const { manager } = SourceUploadStubs

const { id: _id, previousEditionId: _previous, ...details } = syllabusEditionSample

const unknownSession = ExamSessionId.make('0198a000-0000-7000-8000-000000000069')

const directorySession: DirectorySession = {
  id: sessionId,
  generalChamberId: chamberId,
  name: 'Spring',
  writtenAt: day('2026-05-01'),
}

const creating = ({ series = true, file = true, taken = false, session = sessionId } = {}) => {
  const journal = makeJournal()

  const services = Layer.mergeAll(
    journal.transaction,
    SourceUploadStubs.staffServices(journal),
    Layer.mock(SyllabusReader, {
      findSeries: () => Effect.succeed(series ? Option.some(syllabusSeriesSample) : Option.none()),
      latestEditionUntil: () => Effect.succeedSome(syllabusEditionId),
    }),
    Layer.mock(QualificationDirectory, {
      sessions: Effect.succeed([directorySession]),
    }),
    Layer.mock(StoredFiles, {
      pdf: () => Effect.succeed(file ? Option.some(pdfAsset) : Option.none()),
    }),
    Layer.mock(SyllabusRepository, {
      createEdition: edition =>
        journal
          .note(`follows ${Option.getOrThrow(edition.previousEditionId)}`)
          .pipe(Effect.as(taken ? Option.none() : Option.some({ id: syllabusEditionId }))),
    }),
  )

  const create = CreateSyllabusEditionCommand.execute({
    actorId: manager,
    edition: { ...details, sessionIds: [session] },
  }).pipe(Effect.provide(services))

  return { journal, create }
}

describe('CreateSyllabusEditionCommand', () => {
  it.effect('links the edition to the one published before it', () => {
    const { journal, create } = creating()

    return Effect.gen(function* () {
      expect(yield* create).toEqual({ id: syllabusEditionId })
      expect(journal.entries).toContain(`follows ${syllabusEditionId}`)
      expect(journal.entries).toContain(`activity create_syllabus_edition ${syllabusEditionId}`)
    })
  })

  it.effect.each([
    { situation: 'a missing series', given: { series: false }, error: new SyllabusNotFound() },
    {
      situation: 'a session of no such chamber',
      given: { session: unknownSession },
      error: new SyllabusRefused({ reason: 'unknownSession' }),
    },
    {
      situation: 'a file that was not uploaded',
      given: { file: false },
      error: new SyllabusRefused({ reason: 'missingFile' }),
    },
    { situation: 'a number already used', given: { taken: true }, error: new SyllabusConflict() },
  ])('refuses $situation', ({ given, error }) => {
    const { journal, create } = creating(given)

    return Effect.gen(function* () {
      expect(yield* Effect.flip(create)).toEqual(error)
      expect(journal.entries.at(-1)).toBe('rollback')
    })
  })
})
