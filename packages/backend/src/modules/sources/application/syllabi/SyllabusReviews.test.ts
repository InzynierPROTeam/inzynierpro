import { describe, expect, it } from '@effect/vitest'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { PathScopeVersionId } from '@inzpro/domain/modules/learning-content/path-scope'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Layer, Option } from 'effect'
import { QualificationDirectory } from '~backend/modules/qualifications/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

import type { AppliedScopeDocument } from '../../domain/PathScopeModel.js'
import type { SyllabusInterpretation } from '../../domain/syllabi/SyllabusModel.js'
import type { ScopeBase } from '../../domain/syllabi/SyllabusScopeRules.js'
import {
  buildId,
  day,
  documentId,
  editionId,
  otherDocumentId,
  otherEditionId,
  sourceDocument,
  sourceEdition,
} from '../../testing/SourceSamples.js'
import * as SourceUploadStubs from '../../testing/SourceUploadStubs.js'
import {
  actItem,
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
import { SyllabusReviews } from './SyllabusReviews.js'

const removedPathId = QualificationPathId.make('10000000-0000-7000-8000-000000000099')

const springSession = ExamSessionId.make('90000000-0000-7000-8000-000000000001')

const autumnSession = ExamSessionId.make('90000000-0000-7000-8000-000000000003')

const springBase: ScopeBase = {
  id: PathScopeVersionId.make('0198a000-0000-7000-8000-000000000071'),
  actsLabel: Option.some('Acts spring'),
  standardsLabel: Option.none(),
  sessions: [],
}

const autumnBase: ScopeBase = {
  ...springBase,
  id: PathScopeVersionId.make('0198a000-0000-7000-8000-000000000072'),
}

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
  readonly confirmedBefore?: Option.Option<SyllabusInterpretation>
  readonly sessionIds?: ReadonlyArray<ExamSessionId>
  readonly appliedVersions?: ReadonlyMap<ExamSessionId, ScopeBase>
}

const layerOf = ({
  published = true,
  confirmed = false,
  applying = [],
  confirmedBefore = Option.none(),
  sessionIds = [],
  appliedVersions = new Map(),
}: Given = {}) => {
  const journal = makeJournal()

  const layer = SyllabusReviews.layer.pipe(
    Layer.provideMerge(
      Layer.mergeAll(
        journal.transaction,
        SourceUploadStubs.staffServices(journal),
        Layer.mock(QualificationDirectory, {
          chambers: Effect.succeed([]),
          paths: Effect.succeed([]),
        }),
        Layer.mock(SyllabusReader, {
          findEdition: () => Effect.succeedSome({ ...syllabusEditionSample, sessionIds }),
          findSeries: () => Effect.succeedSome(syllabusSeriesSample),
          latestInterpretation: () => Effect.succeedSome(interpretationSample([actItem])),
          latestConfirmedInterpretation: () => Effect.succeed(confirmedBefore),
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
          appliedVersion: (_, sessionId) =>
            Effect.succeed(
              Option.flatMap(sessionId, id => Option.fromUndefinedOr(appliedVersions.get(id))),
            ),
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

describe('SyllabusReviews', () => {
  it.effect('names the documents a path gains and loses', () => {
    const dropped = { ...earlierAct, documentId: otherDocumentId }
    const { layer } = layerOf({ applying: [dropped] })

    return Effect.gen(function* () {
      const review = yield* SyllabusReviews.use(reviews => reviews.review(syllabusEditionId))

      expect(review.paths).toMatchObject([
        { addedDocumentIds: [documentId], droppedDocumentIds: [otherDocumentId] },
      ])
      expect(review.differences).toEqual([{ change: 'added', title: 'Act', aspects: [] }])
    }).pipe(Effect.provide(layer))
  })

  it.effect('drops the documents of a path the new list no longer names', () => {
    const { layer } = layerOf({
      applying: [earlierAct],
      confirmedBefore: Option.some(
        interpretationSample([
          { ...actItem, paths: [{ pathId: removedPathId, depth: Option.none() }] },
        ]),
      ),
    })

    return Effect.gen(function* () {
      const review = yield* SyllabusReviews.use(reviews => reviews.review(syllabusEditionId))

      expect(review.paths).toContainEqual(
        expect.objectContaining({
          pathId: removedPathId,
          documents: [],
          droppedDocumentIds: [documentId],
        }),
      )
    }).pipe(Effect.provide(layer))
  })

  it.effect('keeps each session on its own base when the sessions studied different lists', () => {
    const { layer } = layerOf({
      sessionIds: [springSession, autumnSession],
      appliedVersions: new Map([
        [springSession, springBase],
        [autumnSession, autumnBase],
      ]),
    })

    return Effect.gen(function* () {
      const review = yield* SyllabusReviews.use(reviews => reviews.review(syllabusEditionId))

      expect(
        review.paths[0]?.versions.map(({ base, sessionIds }) => ({ base, sessionIds })),
      ).toEqual([
        { base: Option.some(springBase), sessionIds: [springSession] },
        { base: Option.some(autumnBase), sessionIds: [autumnSession] },
      ])
    }).pipe(Effect.provide(layer))
  })
})
