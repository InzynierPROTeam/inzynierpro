import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { StaffPermissionMissing } from '~backend/modules/staff/public.js'
import { FileStorage } from '~backend/runtime/storage/FileStorage.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'
import { makeJournal } from '~backend/testing/Journal.js'

import { SyllabusNotFound } from '../../domain/syllabi/SyllabusErrors.js'
import {
  buildId,
  documentId,
  editionId,
  pdfAsset,
  sourceDocument,
} from '../../testing/SourceSamples.js'
import * as SourceUploadStubs from '../../testing/SourceUploadStubs.js'
import {
  actItem,
  documentItem,
  interpretationSample,
  syllabusEditionId,
  syllabusEditionSample,
  syllabusSeriesSample,
} from '../../testing/SyllabusSamples.js'
import { SourceReader } from '../ports/SourceReader.js'
import { SyllabusReader } from '../ports/SyllabusReader.js'
import * as GetSyllabusEditionQuery from './GetSyllabusEditionQuery.js'

const { manager } = SourceUploadStubs

const reading = ({ edition = true, refused = false } = {}) =>
  GetSyllabusEditionQuery.execute({ actorId: manager, editionId: syllabusEditionId }).pipe(
    Effect.provide(
      Layer.mergeAll(
        SourceUploadStubs.staffServices(makeJournal(), { refusedAtOnce: refused }),
        Layer.mock(SyllabusReader, {
          findEdition: () =>
            Effect.succeed(edition ? Option.some(syllabusEditionSample) : Option.none()),
          findSeries: () => Effect.succeedSome(syllabusSeriesSample),
          latestInterpretation: () =>
            Effect.succeedSome(interpretationSample([actItem, documentItem])),
          buildOutcomes: () =>
            Effect.succeed([
              {
                buildId,
                failed: false,
                editionId: Option.some(editionId),
                documentId: Option.some(documentId),
              },
            ]),
        }),
        Layer.mock(SourceReader, { find: () => Effect.succeedSome(sourceDocument()) }),
        Layer.mock(StoredFiles, { pdf: () => Effect.succeedSome(pdfAsset) }),
        Layer.mock(FileStorage, {
          signedGetUrl: key => Effect.succeed(`https://storage.example.com/${key}`),
        }),
      ),
    ),
  )

describe('GetSyllabusEditionQuery', () => {
  it.effect('answers the list with its file and what each item became', () =>
    Effect.gen(function* () {
      const details = yield* reading()

      expect(details.pdf).toEqual({
        url: 'https://storage.example.com/pdf/act',
        pageCount: 3,
      })
      expect(details.items.map(item => [item.item.title, Option.isSome(item.build)])).toEqual([
        ['Act', true],
        ['Standard', false],
      ])
      expect(details.items.map(item => item.document)).toEqual([
        Option.some(sourceDocument()),
        Option.some(sourceDocument()),
      ])
    }),
  )

  it.effect('knows nothing of a missing edition', () =>
    Effect.gen(function* () {
      expect(yield* Effect.flip(reading({ edition: false }))).toEqual(new SyllabusNotFound())
    }),
  )

  it.effect('gives no file to a member without the source permission', () =>
    Effect.gen(function* () {
      expect(yield* Effect.flip(reading({ refused: true }))).toEqual(
        new StaffPermissionMissing({ permission: 'sources:manage' }),
      )
    }),
  )
})
