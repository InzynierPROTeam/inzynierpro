import { describe, expect, it } from '@effect/vitest'
import { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import { designQualificationKindCode } from '@inzpro/domain/modules/qualification-paths/qualification-kind'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { unrestrictedQualificationScopeCode } from '@inzpro/domain/modules/qualification-paths/qualification-scope'
import { structuralSpecializationCode } from '@inzpro/domain/modules/qualification-paths/specialization'
import { Effect, Layer, Option } from 'effect'
import {
  type DirectoryPath,
  QualificationDirectory,
} from '~backend/modules/qualifications/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

import { SyllabusNotFound, SyllabusRefused } from '../../domain/syllabi/SyllabusErrors.js'
import type { RequestedSyllabusItem, SyllabusItem } from '../../domain/syllabi/SyllabusModel.js'
import { buildId, pathId } from '../../testing/SourceSamples.js'
import * as SourceUploadStubs from '../../testing/SourceUploadStubs.js'
import {
  actItem,
  chamberId,
  interpretationId,
  interpretationSample,
  requestedAct,
  requestedDocument,
  syllabusEditionId,
  syllabusEditionSample,
} from '../../testing/SyllabusSamples.js'
import { EliBuildBacklogReader } from '../ports/EliBuildBacklogReader.js'
import { EliBuildReader } from '../ports/EliBuildReader.js'
import { EliBuildRepository } from '../ports/EliBuildRepository.js'
import { EliBuildScheduler } from '../ports/EliBuildScheduler.js'
import { ReferenceDocumentRepository } from '../ports/ReferenceDocumentRepository.js'
import { SourceReader } from '../ports/SourceReader.js'
import { SyllabusReader } from '../ports/SyllabusReader.js'
import { SyllabusRepository } from '../ports/SyllabusRepository.js'
import { ReferenceDocuments } from '../ReferenceDocuments.js'
import * as SaveSyllabusInterpretationCommand from './SaveSyllabusInterpretationCommand.js'

const { manager } = SourceUploadStubs

const newBuildId = EliBuildId.make('0198a000-0000-7000-8000-000000000039')

const unknownPath = QualificationPathId.make('0198a000-0000-7000-8000-000000000049')

const directoryPath: DirectoryPath = {
  id: pathId,
  generalChamberId: chamberId,
  name: 'Path',
  specialization: { code: structuralSpecializationCode, name: 'Specialization', description: null },
  kind: { code: designQualificationKindCode, name: 'Kind' },
  scope: { code: unrestrictedQualificationScopeCode, name: 'Scope' },
}

type Given = {
  readonly edition?: boolean
  readonly documents?: boolean
  readonly previous?: ReadonlyArray<SyllabusItem>
  readonly failed?: boolean
  readonly items?: ReadonlyArray<RequestedSyllabusItem>
}

const saving = ({
  edition = true,
  documents = true,
  previous,
  failed = false,
  items = [requestedAct, requestedDocument],
}: Given = {}) => {
  const journal = makeJournal()

  const services = Layer.mergeAll(
    journal.transaction,
    SourceUploadStubs.staffServices(journal),
    Layer.mock(SyllabusReader, {
      findEdition: () => Effect.succeedSome(syllabusEditionSample),
      latestInterpretation: () =>
        Effect.succeed(Option.map(Option.fromUndefinedOr(previous), interpretationSample)),
      buildOutcomes: ids =>
        Effect.succeed(
          ids.map(id => ({
            buildId: id,
            failed,
            editionId: Option.none(),
            documentId: Option.none(),
          })),
        ),
    }),
    Layer.mock(SyllabusRepository, {
      lockEdition: () => Effect.succeed(edition),
      addInterpretation: interpretation =>
        journal
          .note(
            `save ${interpretation.version} ${interpretation.items
              .flatMap(item => (item.target.kind === 'act' ? [item.target.buildId] : []))
              .join()}`,
          )
          .pipe(Effect.as({ id: interpretationId })),
    }),
    Layer.mock(QualificationDirectory, {
      paths: Effect.succeed([directoryPath]),
    }),
    Layer.mock(ReferenceDocuments, { exist: () => Effect.succeed(documents) }),
    Layer.mock(EliBuildReader, { latest: () => Effect.succeedNone }),
    Layer.mock(EliBuildBacklogReader, {}),
    Layer.mock(EliBuildRepository, { create: () => Effect.succeed({ id: newBuildId }) }),
    Layer.mock(EliBuildScheduler, { offer: id => journal.note(`offer ${id}`) }),
    Layer.mock(ReferenceDocumentRepository, { lockEliIdentifier: () => Effect.void }),
    Layer.mock(SourceReader, {}),
  )

  const save = SaveSyllabusInterpretationCommand.execute({
    actorId: manager,
    editionId: syllabusEditionId,
    items,
    openReview: id => journal.note(`review ${id}`),
  }).pipe(Effect.provide(services))

  return { journal, save }
}

const pathItem = (ids: ReadonlyArray<typeof pathId>): RequestedSyllabusItem => ({
  ...requestedDocument,
  paths: ids.map(id => ({ pathId: id, depth: Option.none() })),
})

describe('SaveSyllabusInterpretationCommand', () => {
  it.effect('starts a build for each act of a first interpretation', () => {
    const { journal, save } = saving()

    return Effect.gen(function* () {
      expect(yield* save).toEqual({ id: interpretationId, version: 1 })
      expect(journal.entries).toContain(`review ${syllabusEditionId}`)
      expect(journal.entries).toContain(`offer ${newBuildId}`)
      expect(journal.entries).toContain(`save 1 ${newBuildId}`)
      expect(journal.entries).toContain(`activity save_syllabus_interpretation ${interpretationId}`)
    })
  })

  it.effect('keeps the build of an unchanged act in the next version', () => {
    const { journal, save } = saving({ previous: [actItem] })

    return Effect.gen(function* () {
      expect(yield* save).toMatchObject({ version: 2 })
      expect(journal.entries).toContain(`save 2 ${buildId}`)
      expect(journal.entries).not.toContain(`offer ${newBuildId}`)
    })
  })

  it.effect('builds an act again once its build has failed', () => {
    const { journal, save } = saving({ previous: [actItem], failed: true })

    return Effect.gen(function* () {
      yield* save

      expect(journal.entries).toContain(`save 2 ${newBuildId}`)
    })
  })

  it.effect.each([
    { situation: 'a missing edition', given: { edition: false }, error: new SyllabusNotFound() },
    {
      situation: 'a path that does not exist',
      given: { items: [pathItem([unknownPath])] },
      error: new SyllabusRefused({ reason: 'unknownPath' }),
    },
    {
      situation: 'a path named twice',
      given: { items: [pathItem([pathId, pathId])] },
      error: new SyllabusRefused({ reason: 'repeatedPath' }),
    },
    {
      situation: 'a document that does not exist',
      given: { documents: false },
      error: new SyllabusRefused({ reason: 'unknownDocument' }),
    },
  ])('refuses $situation', ({ given, error }) => {
    const { journal, save } = saving(given)

    return Effect.gen(function* () {
      expect(yield* Effect.flip(save)).toEqual(error)
      expect(journal.entries.at(-1)).toBe('rollback')
    })
  })
})
