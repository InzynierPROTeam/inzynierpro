import { describe, expect, it } from '@effect/vitest'
import { PageNumber } from '@inzpro/domain/common/pagination'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { EliUnitCount } from '@inzpro/domain/modules/learning-content/eli-build'
import { Effect, Layer, Option } from 'effect'

import type { EliBuild } from '../../domain/EliBuildModel.js'
import { amendingId, eliBuild, report } from '../../testing/EliSamples.js'
import {
  address,
  buildId,
  day,
  editionId,
  otherEditionId,
  section,
  sourceEdition,
  warning,
} from '../../testing/SourceSamples.js'
import { EliBuildReader } from '../ports/EliBuildReader.js'
import { ReferenceDocumentReader } from '../ports/ReferenceDocumentReader.js'
import { SourceReader } from '../ports/SourceReader.js'
import { ReferenceDocuments } from '../ReferenceDocuments.js'
import { EditionReviews } from './EditionReviews.js'

const before = [section('art:1'), section('art:2'), section('art:3')]

const after = [section('art:1', { title: 'Amended' }), section('art:3'), section('art:4')]

const change = {
  identifier: amendingId,
  article: '1',
  point: 'pint_1',
  instruction: Option.some('changes art. 1'),
  address: address('art:1'),
}

const reviewed = (fields: Parameters<typeof report>[0]) =>
  eliBuild({ editionId: Option.some(editionId), report: Option.some(report(fields)) })

const comparedWithBase = reviewed({
  amendmentBase: Option.some(before),
  changes: [change],
  warnings: [
    {
      kind: 'amendment_unresolved',
      instruction: 'by hand',
      address: Option.none(),
      resolutionAddress: Option.some(address('art:1')),
      handled: true,
    },
  ],
})

const publishedBefore = DocumentEditionId.make('00000000-0000-7000-8000-000000000099')

const published = [section('art:1'), section('art:3'), section('art:4'), section('art:5')]

const reviews = (input: {
  readonly build?: Option.Option<EliBuild>
  readonly published?: boolean
  readonly discarded?: boolean
  readonly publishedBefore?: Option.Option<DocumentEditionId>
}) =>
  EditionReviews.layer.pipe(
    Layer.provide(
      Layer.mergeAll(
        Layer.mock(EliBuildReader, {
          find: () => Effect.succeed(input.build ?? Option.some(comparedWithBase)),
          editionWarnings: () => Effect.succeed([warning(0)]),
        }),
        Layer.mock(ReferenceDocumentReader, {
          siblingOrderedEditionSections: id => {
            if (id === editionId) {
              return Effect.succeed(after)
            }

            return Effect.succeed(id === publishedBefore ? published : before)
          },
        }),
        Layer.mock(ReferenceDocuments, {
          requireEdition: () =>
            Effect.succeed(
              sourceEdition({
                amendingProvisions: [`${amendingId} art.1`, `${amendingId} art.2`],
                publishedAt: input.published ? Option.some(day('2025-02-01')) : Option.none(),
              }),
            ),
        }),
        Layer.mock(SourceReader, {
          edition: id =>
            input.discarded && id === otherEditionId
              ? Effect.succeedNone
              : Effect.succeedSome(sourceEdition({ publishedAt: Option.some(day('2024-02-01')) })),
          previousPublishedStructuredEdition: () =>
            Effect.succeed(Option.map(input.publishedBefore ?? Option.none(), id => ({ id }))),
        }),
      ),
    ),
  )

const read = Effect.flatMap(EditionReviews, service => service.read(editionId, buildId))

const counts = (review: {
  readonly addedCount: Option.Option<number>
  readonly changedCount: Option.Option<number>
  readonly removedCount: Option.Option<number>
}) => [review.addedCount, review.changedCount, review.removedCount].map(Option.getOrNull)

describe('EditionReviews', () => {
  it.effect.each([
    { published: false, warnings: 1 },
    { published: true, warnings: 0 },
  ])('summarises the review of an edition, published: $published', row =>
    Effect.gen(function* () {
      const review = yield* read

      expect(review.unitCount).toBe(EliUnitCount.make(3))
      expect(review.amendingActs).toEqual([amendingId])
      expect(counts(review)).toEqual([1, 1, 1])
      expect(review.warnings).toHaveLength(row.warnings)
    }).pipe(Effect.provide(reviews({ published: row.published }))),
  )

  it.effect.each([
    {
      situation: 'the published edition before it',
      comparison: Option.some({
        previousEditionId: otherEditionId,
        added: [],
        changed: [],
        removed: [],
      }),
      counted: [1, 1, 1],
    },
    { situation: 'nothing', comparison: Option.none(), counted: [null, null, null] },
  ])('compares a build without a base of its own with $situation', ({ comparison, counted }) =>
    Effect.gen(function* () {
      expect(counts(yield* read)).toEqual(counted)
    }).pipe(Effect.provide(reviews({ build: Option.some(reviewed({ comparison })) }))),
  )

  it.effect.each([
    {
      situation: 'the published edition before it, whatever was read from the discarded one',
      amendmentBase: Option.some(before),
      publishedBefore: Option.some(publishedBefore),
      counted: [0, 1, 1],
    },
    {
      situation: 'the published edition before it, when an import read the draft as it was removed',
      amendmentBase: Option.some([]),
      publishedBefore: Option.some(publishedBefore),
      counted: [0, 1, 1],
    },
    {
      situation: 'nothing without a published edition before it',
      amendmentBase: Option.some(before),
      publishedBefore: Option.none(),
      counted: [null, null, null],
    },
  ])('once the compared draft is discarded, compares with $situation', row =>
    Effect.gen(function* () {
      expect(counts(yield* read)).toEqual(row.counted)
    }).pipe(
      Effect.provide(
        reviews({
          build: Option.some(
            reviewed({
              amendmentBase: row.amendmentBase,
              comparison: Option.some({
                previousEditionId: otherEditionId,
                added: [],
                changed: [],
                removed: [],
              }),
            }),
          ),
          discarded: true,
          publishedBefore: row.publishedBefore,
        }),
      ),
    ),
  )

  it.effect.each([
    { situation: 'a build that does not exist', build: Option.none<EliBuild>() },
    { situation: 'a build without a report', build: Option.some(eliBuild()) },
    {
      situation: 'a build of another edition',
      build: Option.some(
        eliBuild({ editionId: Option.some(otherEditionId), report: Option.some(report()) }),
      ),
    },
  ])('refuses $situation', ({ build }) =>
    Effect.gen(function* () {
      expect((yield* Effect.flip(read))._tag).toBe('EliBuildNotFound')
    }).pipe(Effect.provide(reviews({ build }))),
  )

  it.effect('pages the changed units with their instructions', () =>
    Effect.gen(function* () {
      const editionReviews = yield* EditionReviews
      const page = yield* editionReviews.listChanges(editionId, buildId, {})

      expect(page.meta.total).toBe(1)
      expect(page.data[0]).toMatchObject({
        before: before[0],
        after: after[0],
        beforePosition: 1,
        afterPosition: 1,
        instructions: [change],
        manualInstructions: ['by hand'],
      })

      const next = yield* editionReviews.listChanges(editionId, buildId, {
        page: PageNumber.make(2),
      })

      expect(next.data).toEqual([])
    }).pipe(Effect.provide(reviews({}))),
  )
})
