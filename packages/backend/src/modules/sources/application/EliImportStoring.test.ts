import { describe, expect, it } from '@effect/vitest'
import { ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import { Effect, Layer, Option } from 'effect'
import { FileUploads } from '~backend/runtime/storage/FileUploads.js'
import { makeJournal } from '~backend/testing/Journal.js'

import { amendingId, baseText } from '../testing/EliSamples.js'
import {
  buildId,
  day,
  documentId,
  editionId,
  otherEditionId,
  pdfAssetId,
  section,
  sourceDocument,
  sourceEdition,
} from '../testing/SourceSamples.js'
import type { LoadedBuild } from './EliImportLoading.js'
import { EliImportStoring } from './EliImportStoring.js'
import { EditionRepository } from './ports/EditionRepository.js'
import { EliBuildReader } from './ports/EliBuildReader.js'
import { EliBuildRepository } from './ports/EliBuildRepository.js'
import { ReferenceDocumentReader } from './ports/ReferenceDocumentReader.js'
import { ReferenceDocumentRepository } from './ports/ReferenceDocumentRepository.js'
import { SourceReader } from './ports/SourceReader.js'

const act = baseText()

const baseFile = {
  ...act.pdf,
  id: ContentAssetId.make(buildId),
  title: 'Base',
  sourceUrl: 'https://eli.gov.pl/eli/DU/2024/10/ogl',
  storageKey: 'sources/base',
}

const loadedBuild = (fields: Partial<LoadedBuild> = {}): LoadedBuild => ({
  id: buildId,
  act,
  original: Option.some(act),
  files: [baseFile],
  baseFile,
  provisions: [],
  editorial: false,
  amended: false,
  sections: act.sections,
  stateDate: act.stateDate,
  effectiveFrom: act.effectiveFrom,
  changes: [],
  warnings: [],
  ...fields,
})

type World = {
  readonly stored?: boolean
  readonly known?: boolean
  readonly takenCodes?: ReadonlyArray<string>
  readonly matching?: 'published' | 'draft'
}

const storing = (world: World = {}) => {
  const journal = makeJournal()

  const services = EliImportStoring.layer.pipe(
    Layer.provide(
      Layer.mergeAll(
        Layer.mock(SourceReader, {
          byEliIdentifier: () =>
            Effect.succeed(world.known ? Option.some(sourceDocument()) : Option.none()),
          byCode: code =>
            Effect.succeed(
              world.takenCodes?.includes(code) ? Option.some(sourceDocument()) : Option.none(),
            ),
          matchingBaseEdition: () =>
            Effect.succeed(world.matching ? Option.some({ id: editionId }) : Option.none()),
          edition: () =>
            Effect.succeedSome(
              sourceEdition({
                publishedAt:
                  world.matching === 'published' ? Option.some(day('2025-01-01')) : Option.none(),
              }),
            ),
          hasSections: () => Effect.succeed(true),
          officialFiles: () => Effect.succeed([]),
          previousStructuredEdition: () => Effect.succeedNone,
        }),
        Layer.mock(ReferenceDocumentRepository, {
          lockEliIdentifier: identifier => journal.note(`lock ${identifier}`),
          create: document =>
            journal.note(`document ${document.code}`).pipe(Effect.as({ id: documentId })),
        }),
        Layer.mock(ReferenceDocumentReader, {
          siblingOrderedEditionSections: () => Effect.succeed([section('art:1')]),
        }),
        Layer.mock(EditionRepository, {
          lockEdition: () => Effect.void,
          create: edition =>
            journal
              .note(`edition ${edition.textKind} ${edition.availability} of ${edition.label}`)
              .pipe(Effect.as({ id: otherEditionId })),
          replaceSections: (_, sections) => journal.note(`sections ${sections.length}`),
          recordOfficialFiles: (_, files) => journal.note(`official files ${files.length}`),
        }),
        Layer.mock(EliBuildReader, {
          find: () =>
            Effect.succeedSome({
              id: buildId,
              identifier: act.identifier,
              amendments: Option.none(),
              editionId: world.stored ? Option.some(editionId) : Option.none(),
              report: Option.none(),
            }),
          firstEditionBuild: () => Effect.succeedNone,
          hasOpenWarning: () => Effect.succeed(false),
        }),
        Layer.mock(EliBuildRepository, {
          complete: (_, edition) => journal.note(`complete ${edition}`),
          recordFailure: (_, reason) => journal.note(`failure ${reason}`),
        }),
        Layer.mock(FileUploads, {
          record: asset => journal.note(`record ${asset.id}`),
        }),
      ),
    ),
  )

  const store = (loaded: LoadedBuild) =>
    Effect.flatMap(EliImportStoring, imports => imports.store(loaded)).pipe(
      Effect.provide(services),
    )

  return { journal, services, store }
}

describe('EliImportStoring', () => {
  it.effect('stores nothing for a build that another delivery stored', () => {
    const { journal, store } = storing({ stored: true })

    return Effect.gen(function* () {
      expect(yield* store(loadedBuild())).toEqual(Option.none())
      expect(journal.entries).toEqual([`lock ${act.identifier}`])
    })
  })

  it.effect('creates the document under a free code, its edition, files and report', () => {
    const { journal, store } = storing({ takenCodes: ['eli-du-2024-10'] })

    return Effect.gen(function* () {
      expect(yield* store(loadedBuild())).toEqual(
        Option.some({ editionId: otherEditionId, published: false }),
      )
      expect(journal.entries).toEqual([
        `lock ${act.identifier}`,
        'document eli-du-2024-10-2',
        `record ${baseFile.id}`,
        `edition official_consolidated full_content of ${act.label}`,
        'sections 2',
        `complete ${otherEditionId}`,
      ])
    })
  })

  it.effect('records the official files of a consolidation', () => {
    const { journal, store } = storing({ known: true, matching: 'draft' })

    return Effect.gen(function* () {
      yield* store(
        loadedBuild({
          amended: true,
          editorial: true,
          sections: [],
          provisions: [`${amendingId} art.1`],
          files: [baseFile, { ...baseFile, id: pdfAssetId }],
        }),
      )

      expect(journal.entries).toContain('official files 2')
      expect(journal.entries).toContain(
        'edition editorial_consolidation pdf_only of tekst ujednolicony wg wykazu, stan na 2024-01-01',
      )
    })
  })

  it.effect.each([
    { matching: 'published' as const, published: true },
    { matching: 'draft' as const, published: false },
  ])('reuses a matching $matching edition', ({ matching, published }) => {
    const { journal, store } = storing({ known: true, matching })

    return Effect.gen(function* () {
      expect(yield* store(loadedBuild())).toEqual(Option.some({ editionId, published }))
      expect(journal.entries).toEqual([`lock ${act.identifier}`, `complete ${editionId}`])
    })
  })

  it.effect('refuses a consolidated text of an act it cannot name', () => {
    const { store } = storing()

    return Effect.gen(function* () {
      const failure = yield* Effect.flip(store(loadedBuild({ original: Option.none() })))

      expect(failure._tag).toBe('SourceConflict')
    })
  })

  it.effect.each([
    { tag: 'EliUnavailable', recorded: ['failure EliUnavailable'] },
    { tag: 'Unforeseen', recorded: [] },
  ])('records a failure of $tag only when it is a known one', ({ tag, recorded }) => {
    const { journal, services } = storing()

    return Effect.gen(function* () {
      const eliImportStoring = yield* EliImportStoring

      yield* eliImportStoring.recordFailure(buildId, { _tag: tag })

      expect(journal.entries).toEqual(recorded)
    }).pipe(Effect.provide(services))
  })
})
