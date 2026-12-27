import { describe, expect, it } from '@effect/vitest'
import { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import type { SyllabusKind } from '@inzpro/domain/modules/learning-content/syllabus'
import { designQualificationKindCode } from '@inzpro/domain/modules/qualification-paths/qualification-kind'
import { unrestrictedQualificationScopeCode } from '@inzpro/domain/modules/qualification-paths/qualification-scope'
import { architecturalSpecializationCode } from '@inzpro/domain/modules/qualification-paths/specialization'
import { Effect, Layer, Option } from 'effect'
import {
  type DirectoryPath,
  QualificationDirectory,
} from '~backend/modules/qualifications/public.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'
import { FileStorage } from '~backend/runtime/storage/FileStorage.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'
import { makeJournal } from '~backend/testing/Journal.js'

import { EliUnavailable } from '../../domain/EliErrors.js'
import { SyllabusNotFound, SyllabusRefused } from '../../domain/syllabi/SyllabusErrors.js'
import type { PdfPage } from '../../domain/syllabi/SyllabusReadingModel.js'
import {
  documentId,
  editionId as documentEditionId,
  pathId,
  pdfAsset,
  sourceDocument,
} from '../../testing/SourceSamples.js'
import * as SourceUploadStubs from '../../testing/SourceUploadStubs.js'
import {
  chamberId,
  syllabusEditionId,
  syllabusEditionSample,
  syllabusSeriesSample,
} from '../../testing/SyllabusSamples.js'
import { EditionRepository } from '../ports/EditionRepository.js'
import { EliClient } from '../ports/EliClient.js'
import { ReferenceDocumentRepository } from '../ports/ReferenceDocumentRepository.js'
import { SourceReader } from '../ports/SourceReader.js'
import { SyllabusPdfReader } from '../ports/SyllabusPdfReader.js'
import { SyllabusReader } from '../ports/SyllabusReader.js'
import { SyllabusRepository } from '../ports/SyllabusRepository.js'
import * as ReadSyllabusEditionCommand from './ReadSyllabusEditionCommand.js'

const { manager } = SourceUploadStubs

const missingAct = EliIdentifier.make('DU/2025/1')

const page = (...lines: ReadonlyArray<string>): PdfPage => ({
  width: 595,
  texts: lines.map((text, index) => ({ x: 70, y: 800 - index * 14, width: 100, text })),
})

const item = (number: number, citation: string) => [
  `${number}. Ustawa ${number} (${citation})`,
  'Wymagana znajomość do:',
  '1) Projektowania bez ograniczeń – S',
]

const columns = ['Kb', 'ID', 'IM', 'IKl', 'IKz', 'IH', 'IW', 'IT', 'IS', 'IE']

const at = (x: number, y: number, text: string) => ({ x, y, width: 8, text })

const standardsPage: PdfPage = {
  width: 595,
  texts: [
    ...columns.map((name, index) => at(346 + index * 23, 757, name)),
    ...['1', '2', '3'].map((number, index) => at(47 + index * 80, 742, number)),
    at(50, 702, '1'),
    at(88, 702, '728'),
    at(126, 702, 'Rysunek budowlany.'),
    at(126, 680, 'PN-B-01025:2004'),
    at(346, 702, 'P'),
  ],
}

const directoryPath: DirectoryPath = {
  id: pathId,
  generalChamberId: chamberId,
  name: 'Path',
  specialization: {
    code: architecturalSpecializationCode,
    name: 'Specialization',
    description: null,
  },
  kind: { code: designQualificationKindCode, name: 'Kind' },
  scope: { code: unrestrictedQualificationScopeCode, name: 'Scope' },
}

type Given = {
  readonly kind?: SyllabusKind
  readonly edition?: boolean
  readonly chamber?: string
  readonly existing?: boolean
  readonly published?: boolean
  readonly pages?: ReadonlyArray<PdfPage>
}

const reading = ({
  edition = true,
  chamber = 'iarp',
  kind = 'legal_acts',
  existing = false,
  published = false,
  pages = [page(...item(1, 'Dz.U. z 2025 r. poz. 418'), ...item(2, 'Dz.U. z 2025 r. poz. 1'))],
}: Given = {}) => {
  const journal = makeJournal()

  const services = Layer.mergeAll(
    journal.transaction,
    SourceUploadStubs.staffServices(journal),
    Layer.mock(SyllabusReader, {
      findEdition: () =>
        Effect.succeed(edition ? Option.some(syllabusEditionSample) : Option.none()),
      findSeries: () => Effect.succeedSome({ ...syllabusSeriesSample, kind }),
    }),
    Layer.mock(QualificationDirectory, {
      chambers: Effect.succeed([{ id: chamberId, code: chamber, shortName: 'Chamber' }]),
      paths: Effect.succeed([directoryPath]),
    }),
    Layer.mock(StoredFiles, { pdf: () => Effect.succeedSome(pdfAsset) }),
    Layer.mock(FileStorage, { read: () => Effect.succeed(new Uint8Array()) }),
    Layer.mock(SyllabusPdfReader, { pages: () => Effect.succeed(pages) }),
    Layer.mock(EliClient, {
      publication: identifier =>
        identifier === missingAct
          ? Effect.fail(new InfrastructureError({ service: 'EliClient', cause: 'missing' }))
          : Effect.fail(new EliUnavailable({ identifier, cause: 'timeout' })),
    }),
    Layer.mock(SourceReader, {
      byCode: () =>
        Effect.succeed(
          existing
            ? Option.some({
                ...sourceDocument(),
                currentEditionId: published ? Option.some(documentEditionId) : Option.none(),
              })
            : Option.none(),
        ),
    }),
    Layer.mock(ReferenceDocumentRepository, {
      create: details =>
        journal.note(`create ${details.code} ${details.kind}`).pipe(Effect.as({ id: documentId })),
    }),
    Layer.mock(EditionRepository, {
      create: details =>
        journal.note(`edition ${details.label}`).pipe(Effect.as({ id: documentEditionId })),
      publish: () => journal.note('publish'),
      makeCurrent: () => journal.note('current'),
    }),
    Layer.mock(SyllabusRepository, {
      recordReading: (_editionId, unreadableRows) => journal.note(`reading ${unreadableRows}`),
    }),
  )

  const read = ReadSyllabusEditionCommand.execute({
    actorId: manager,
    editionId: syllabusEditionId,
    openReview: id => journal.note(`review ${id}`),
  }).pipe(Effect.provide(services))

  return { journal, read }
}

describe('ReadSyllabusEditionCommand', () => {
  it.effect('reads the whole list while ELI is down and says which acts went unchecked', () =>
    Effect.gen(function* () {
      const proposal = yield* reading({
        pages: [page(...item(1, 'Dz.U. z 2025 r. poz. 2'))],
      }).read

      expect(proposal.items[0]?.problems).toEqual(['unknownMarking', 'uncheckedCitation'])
    }),
  )

  it.effect('proposes items and flags citations ELI does not know', () =>
    Effect.gen(function* () {
      const found = reading({
        pages: [page(...item(1, 'Dz.U. z 2025 r. poz. 1'))],
      })

      const proposal = yield* found.read

      expect(proposal.items).toMatchObject([
        {
          title: 'Ustawa 1',
          target: Option.some({ kind: 'act', identifier: missingAct }),
          paths: [{ pathId, depth: Option.some('detailed') }],
          problems: ['unknownMarking', 'unknownCitation'],
        },
      ])
      expect(found.journal.entries.slice(-4)).toEqual([
        'reading 1',
        `review ${syllabusEditionId}`,
        `activity read_syllabus_edition ${syllabusEditionId}`,
        'commit',
      ])
    }),
  )

  it.effect('turns standards into documents once', () =>
    Effect.gen(function* () {
      const added = reading({ chamber: 'piib', kind: 'standards', pages: [standardsPage] })

      const known = reading({
        chamber: 'piib',
        kind: 'standards',
        pages: [standardsPage],
        existing: true,
      })

      const published = reading({
        chamber: 'piib',
        kind: 'standards',
        pages: [standardsPage],
        existing: true,
        published: true,
      })

      const proposal = yield* added.read

      yield* known.read
      yield* published.read

      expect(proposal.items).toMatchObject([
        {
          title: 'Rysunek budowlany.',
          target: Option.some({ kind: 'document', documentId }),
          document: Option.some({ abbreviation: 'PN-B-01025:2004' }),
        },
      ])
      expect(added.journal.entries).toEqual(
        expect.arrayContaining([
          'create piib-norm-728 standard',
          'edition PN-B-01025:2004',
          'publish',
          'current',
        ]),
      )
      expect(known.journal.entries.filter(entry => entry.startsWith('create'))).toEqual([])
      expect(known.journal.entries).toContain('publish')
      expect(published.journal.entries).not.toContain('publish')
    }),
  )

  it.effect('refuses a list it cannot read and misses an unknown edition', () =>
    Effect.gen(function* () {
      expect(yield* reading({ chamber: 'other' }).read.pipe(Effect.flip)).toEqual(
        new SyllabusRefused({ reason: 'unsupportedFormat' }),
      )
      expect(yield* reading({ edition: false }).read.pipe(Effect.flip)).toEqual(
        new SyllabusNotFound(),
      )
    }),
  )
})
