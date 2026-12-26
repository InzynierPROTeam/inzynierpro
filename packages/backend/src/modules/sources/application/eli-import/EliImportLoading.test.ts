import { describe, expect, it } from '@effect/vitest'
import { ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import { Effect, Layer, Option } from 'effect'
import { FileUploads } from '~backend/runtime/storage/FileUploads.js'
import { makeJournal } from '~backend/testing/Journal.js'

import type { EliBuild } from '../../domain/EliBuildModel.js'
import { actId, amendingId, baseText, metadata } from '../../testing/EliSamples.js'
import {
  buildId,
  day,
  editionId,
  pdfAssetId,
  section,
  sourceDocument,
} from '../../testing/SourceSamples.js'
import { EliBuildReader } from '../ports/EliBuildReader.js'
import { EliClient } from '../ports/EliClient.js'
import { SourceReader } from '../ports/SourceReader.js'
import { EliAmendmentsService } from './EliAmendmentsService.js'
import { EliBaseTextService } from './EliBaseTextService.js'
import { EliImportLoading } from './EliImportLoading.js'

const build = (fields: Partial<EliBuild> = {}): EliBuild => ({
  id: buildId,
  identifier: actId,
  amendments: Option.none(),
  editionId: Option.none(),
  report: Option.none(),
  ...fields,
})

const loading = (input: {
  readonly run: Option.Option<EliBuild>
  readonly act?: ReturnType<typeof baseText>
  readonly known?: boolean
}) => {
  const journal = makeJournal()

  const services = EliImportLoading.layer.pipe(
    Layer.provide(
      Layer.mergeAll(
        Layer.mock(EliBuildReader, { find: () => Effect.succeed(input.run) }),
        Layer.mock(EliBaseTextService, {
          load: () => Effect.succeed(input.act ?? baseText()),
        }),
        Layer.mock(EliAmendmentsService, {
          build: () =>
            Effect.succeed({
              sections: [section('art:1')],
              warnings: [],
              changes: [],
              provisions: [`${amendingId} art.2`, `${amendingId} art.1`],
              files: [
                {
                  title: 'Change',
                  sourceUrl: 'https://example.org/change',
                  pageCount: baseText().pdf.pageCount,
                  body: new Uint8Array([2]),
                },
              ],
              stateDate: day('2025-03-01'),
            }),
        }),
        Layer.mock(EliClient, {
          publication: identifier =>
            journal
              .note(`publication ${identifier}`)
              .pipe(Effect.as({ metadata: metadata(), pdf: Option.none() })),
        }),
        Layer.mock(SourceReader, {
          byEliIdentifier: () =>
            Effect.succeed(input.known ? Option.some(sourceDocument()) : Option.none()),
        }),
        Layer.mock(FileUploads, {
          nextAssetId: Effect.succeed(pdfAssetId),
          write: file =>
            journal.note(`write ${file.assetId}`).pipe(Effect.as(`sources/${file.assetId}`)),
        }),
      ),
    ),
  )

  const load = Effect.flatMap(EliImportLoading, imports => imports.load(buildId))

  return { journal, load: load.pipe(Effect.provide(services)) }
}

describe('EliImportLoading', () => {
  it.effect.each([
    { situation: 'a build that does not exist', run: Option.none<EliBuild>() },
    {
      situation: 'a build that already has its edition',
      run: Option.some(build({ editionId: Option.some(editionId) })),
    },
  ])('loads nothing for $situation', ({ run }) => {
    const { load } = loading({ run })

    return Effect.gen(function* () {
      expect(yield* load).toEqual(Option.none())
    })
  })

  it.effect('stores the base file of an act under the build id', () => {
    const { journal, load } = loading({ run: Option.some(build()) })

    return Effect.gen(function* () {
      const loaded = Option.getOrThrow(yield* load)

      expect(loaded).toMatchObject({
        amended: false,
        editorial: false,
        provisions: [],
        effectiveFrom: day('2024-02-01'),
      })
      expect(loaded.warnings.map(warning => warning.kind)).toEqual(['empty_unit', 'empty_unit'])
      expect(loaded.baseFile.title).toBe('Prawo budowlane – Dz.U. 2024 poz. 10')
      expect(journal.entries).toEqual([`write ${ContentAssetId.make(buildId)}`])
    })
  })

  it.effect('builds a consolidation with its amending files, provisions ordered', () => {
    const { journal, load } = loading({
      run: Option.some(
        build({ amendments: Option.some({ mode: 'by_date', stateDate: '2025-03-01' }) }),
      ),
    })

    return Effect.gen(function* () {
      const loaded = Option.getOrThrow(yield* load)

      expect(loaded).toMatchObject({
        amended: true,
        editorial: true,
        provisions: [`${amendingId} art.1`, `${amendingId} art.2`],
        effectiveFrom: day('2025-03-01'),
      })
      expect(loaded.files.map(file => file.id)).toEqual([ContentAssetId.make(buildId), pdfAssetId])
      expect(journal.entries).toHaveLength(2)
    })
  })

  it.effect.each([
    { known: true, read: false },
    { known: false, read: true },
  ])('reads the announced act of a consolidated text only when unknown: $known', row => {
    const { journal, load } = loading({
      run: Option.some(build()),
      act: baseText({ documentIdentifier: amendingId }),
      known: row.known,
    })

    return Effect.gen(function* () {
      yield* load

      expect(journal.entries.includes(`publication ${amendingId}`)).toBe(row.read)
    })
  })

  it.effect('refuses a text that holds a section twice', () => {
    const { journal, load } = loading({
      run: Option.some(build()),
      act: baseText({ sections: [section('art:1'), section('art:1')] }),
    })

    return Effect.gen(function* () {
      expect((yield* Effect.flip(load))._tag).toBe('DuplicateEliSection')
      expect(journal.entries).toEqual([])
    })
  })
})
