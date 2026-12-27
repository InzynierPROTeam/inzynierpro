import { describe, expect, it } from '@effect/vitest'
import { PathScopeVersionId } from '@inzpro/domain/modules/learning-content/path-scope'
import { Effect, Layer, Option } from 'effect'
import { QualificationDirectory } from '~backend/modules/qualifications/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

import type { AppliedScopeDocument } from '../../domain/PathScopeModel.js'
import { SyllabusRefused } from '../../domain/syllabi/SyllabusErrors.js'
import {
  buildId,
  day,
  documentId,
  editionId,
  otherDocumentId,
  otherEditionId,
  pathId,
  sourceDocument,
  sourceEdition,
} from '../../testing/SourceSamples.js'
import * as SourceUploadStubs from '../../testing/SourceUploadStubs.js'
import {
  actItem,
  interpretationId,
  interpretationSample,
  syllabusEditionId,
  syllabusEditionSample,
  syllabusSeriesSample,
} from '../../testing/SyllabusSamples.js'
import { EliBuildReader } from '../ports/EliBuildReader.js'
import { PathScopeReader } from '../ports/PathScopeReader.js'
import { PathScopeRepository } from '../ports/PathScopeRepository.js'
import { SourceReader } from '../ports/SourceReader.js'
import { SyllabusReader } from '../ports/SyllabusReader.js'
import { SyllabusRepository } from '../ports/SyllabusRepository.js'
import { SyllabusConfirmation } from './SyllabusConfirmation.js'
import { SyllabusReviews } from './SyllabusReviews.js'

const { manager } = SourceUploadStubs

const kept: AppliedScopeDocument = {
  documentId: otherDocumentId,
  kind: 'standard',
  editionId: Option.none(),
  depth: Option.none(),
  partialScope: Option.none(),
  coveredUnits: [],
}

const earlierAct: AppliedScopeDocument = {
  ...kept,
  documentId,
  kind: 'statute',
  editionId: Option.some(otherEditionId),
}

type Given = {
  readonly published?: boolean
  readonly confirmed?: boolean
  readonly applying?: ReadonlyArray<AppliedScopeDocument>
}

const layerOf = ({ published = true, confirmed = false, applying = [] }: Given = {}) => {
  const journal = makeJournal()

  const layer = SyllabusConfirmation.layer.pipe(
    Layer.provideMerge(SyllabusReviews.layer),
    Layer.provideMerge(
      Layer.mergeAll(
        journal.transaction,
        SourceUploadStubs.staffServices(journal),
        Layer.mock(QualificationDirectory, {
          chambers: Effect.succeed([]),
          paths: Effect.succeed([]),
        }),
        Layer.mock(SyllabusReader, {
          findEdition: () => Effect.succeedSome(syllabusEditionSample),
          findSeries: () => Effect.succeedSome(syllabusSeriesSample),
          latestInterpretation: () => Effect.succeedSome(interpretationSample([actItem])),
          latestConfirmedInterpretation: () => Effect.succeedNone,
          reading: () => Effect.succeedNone,
          confirmedAt: () =>
            Effect.succeed(confirmed ? Option.some(day('2026-02-01')) : Option.none()),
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
        Layer.mock(SyllabusRepository, {
          lockEdition: () => Effect.succeed(true),
          confirm: id => journal.note(`confirm ${id}`),
        }),
        Layer.mock(SourceReader, {
          edition: () =>
            Effect.succeedSome(
              sourceEdition({
                publishedAt: published ? Option.some(day('2026-01-05')) : Option.none(),
              }),
            ),
          find: () => Effect.succeedSome(sourceDocument()),
        }),
        Layer.mock(EliBuildReader, { hasOpenWarning: () => Effect.succeed(false) }),
        Layer.mock(PathScopeReader, {
          applying: () => Effect.succeed(applying),
          appliedVersion: () => Effect.succeedNone,
        }),
        Layer.mock(PathScopeRepository, {
          lock: () => Effect.void,
          register: (_, ids) =>
            Effect.succeed(ids.filter(id => !applying.some(entry => entry.documentId === id))),
          addVersion: version =>
            journal
              .note(
                `version ${version.label} of ${version.documents.map(entry => entry.documentId).join()}`,
              )
              .pipe(
                Effect.as({
                  id: PathScopeVersionId.make('0198a000-0000-7000-8000-000000000065'),
                }),
              ),
        }),
      ),
    ),
  )

  return { journal, layer }
}

const confirm = SyllabusConfirmation.use(confirmation =>
  confirmation.confirm(manager, syllabusEditionId),
)

describe('SyllabusConfirmation', () => {
  it.effect('confirms a scope version per path, keeping the documents of the other list', () => {
    const { journal, layer } = layerOf({ applying: [earlierAct, kept] })

    return Effect.gen(function* () {
      const confirmed = yield* confirm

      expect(confirmed.paths).toMatchObject([
        {
          pathId,
          addedDocumentIds: [],
          droppedDocumentIds: [],
          editionChanges: [{ fromEditionId: otherEditionId, toEditionId: editionId }],
        },
      ])
      expect(journal.entries).toContain(`version List 1/2026 of ${documentId},${otherDocumentId}`)
      expect(journal.entries).toContain(`confirm ${interpretationId}`)
    }).pipe(Effect.provide(layer))
  })

  it.effect.each([
    ['blockedReview', { published: false }],
    ['alreadyConfirmed', { confirmed: true }],
  ] as const)('refuses to confirm with %s', ([reason, given]) => {
    const { journal, layer } = layerOf(given)

    return Effect.gen(function* () {
      const error = yield* Effect.flip(confirm)

      expect(error).toEqual(new SyllabusRefused({ reason }))
      expect(journal.entries.filter(entry => entry.startsWith('version'))).toEqual([])
    }).pipe(Effect.provide(layer))
  })
})
