import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'

import { repealUnit, type EliAmendingArticle } from '../../domain/eli-import/EliAmendmentRules.js'
import type { EliMetadata } from '../../domain/eli-import/EliPublication.js'
import { actId, amendingId, baseText, metadata } from '../../testing/EliSamples.js'
import { address, day } from '../../testing/SourceSamples.js'
import { EliClient } from '../ports/EliClient.js'
import { EliDocumentClient } from '../ports/EliDocumentClient.js'
import { EliAmendmentsService } from './EliAmendmentsService.js'

const repeal = (value: string): EliAmendingArticle['points'][number] => ({
  point: 'pint_1',
  text: `uchyla się ${value}`,
  address: Option.some(address(value)),
  instruction: { operation: repealUnit, address: address(value) },
})

const amending = (fields: Partial<EliAmendingArticle> = {}): EliAmendingArticle => ({
  article: '1',
  targetConfirmed: true,
  commencements: [],
  points: [repeal('art:2')],
  ...fields,
})

const build = (input: {
  readonly articles?: ReadonlyArray<EliAmendingArticle>
  readonly change?: Partial<EliMetadata>
  readonly pdf?: boolean
  readonly stateDate?: string
}) => {
  const change = metadata({
    identifier: amendingId,
    documentIdentifier: amendingId,
    label: 'Dz.U. 2025 poz. 5',
    promulgatedAt: day('2025-01-10'),
    amendedActs: [{ id: actId, date: Option.some(day('2025-02-01')) }],
    ...input.change,
  })

  const services = EliAmendmentsService.layer.pipe(
    Layer.provide(
      Layer.mergeAll(
        Layer.mock(EliClient, {
          publication: () =>
            Effect.succeed({
              metadata: change,
              pdf:
                input.pdf === false ? Option.none() : Option.some({ name: 'a.pdf', category: 'O' }),
            }),
          html: () => Effect.succeed('<html></html>'),
          pdf: () => Effect.succeed(new Uint8Array([2])),
        }),
        Layer.mock(EliDocumentClient, {
          amendments: () => Effect.succeed(input.articles ?? [amending()]),
          inspectPdf: () =>
            Effect.succeed({
              pageCount: baseText().pdf.pageCount,
              articleCount: Option.none(),
            }),
        }),
      ),
    ),
  )

  return Effect.flatMap(EliAmendmentsService, amendments =>
    amendments.build(
      baseText(),
      metadata({
        amendments: [{ id: amendingId, date: Option.some(day('2025-02-01')) }],
      }),
      { mode: 'by_date', stateDate: input.stateDate ?? '2025-06-01' },
    ),
  ).pipe(Effect.provide(services))
}

describe('EliAmendmentsService', () => {
  it.effect('applies a due amendment and keeps its official file', () =>
    Effect.gen(function* () {
      const text = yield* build({})

      expect(text.provisions).toEqual([`${amendingId} art.1`])
      expect(text.changes.map(change => change.address)).toEqual(['art:2'])
      expect(text.warnings).toEqual([])
      expect(text.files).toMatchObject([
        {
          title: 'Zmiana: Dz.U. 2025 poz. 5',
          sourceUrl: `https://eli.gov.pl/eli/${amendingId}/ogl`,
        },
      ])
    }),
  )

  it.effect.each([
    { situation: 'is not yet in force', input: { stateDate: '2025-01-15' } },
    { situation: 'was promulgated after the state date', input: { stateDate: '2025-01-05' } },
  ])('leaves out an amendment that $situation', ({ input }) =>
    Effect.gen(function* () {
      const text = yield* build(input)

      expect([text.provisions, text.changes, text.files, text.warnings]).toEqual([[], [], [], []])
    }),
  )

  it.effect.each([
    {
      situation: 'an instruction it cannot apply',
      articles: [amending({ points: [repeal('art:9')] })],
      warnings: 1,
    },
    {
      situation: 'two commencements of one point',
      articles: [
        amending({
          commencements: [
            { point: '', date: Option.some(day('2025-03-01')) },
            { point: 'pint_1', date: Option.some(day('2025-04-01')) },
          ],
        }),
      ],
      warnings: 1,
    },
    {
      situation: 'an article it cannot confirm',
      articles: [amending({ targetConfirmed: false, points: [] })],
      warnings: 1,
    },
    { situation: 'no article at all', articles: [], warnings: 1 },
  ])('warns about $situation and changes nothing', ({ articles, warnings }) =>
    Effect.gen(function* () {
      const text = yield* build({ articles })

      expect(text.changes).toEqual([])
      expect(text.warnings).toHaveLength(warnings)
      expect(text.files).toHaveLength(1)
    }),
  )

  it.effect('takes the date of the exception that covers the point', () =>
    Effect.gen(function* () {
      const text = yield* build({
        articles: [
          amending({ commencements: [{ point: 'pint_1', date: Option.some(day('2025-07-01')) }] }),
        ],
      })

      expect([text.changes, text.files]).toEqual([[], []])
    }),
  )

  it.effect('starts from an empty text before the date of the base', () =>
    Effect.gen(function* () {
      const text = yield* build({ stateDate: '2023-06-01' })

      expect(text.sections).toEqual([])
      expect(text.warnings.map(warning => warning.reason)).toEqual(['stateDateBeforeBase'])
    }),
  )

  it.effect('refuses an amendment without an official PDF', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(build({ pdf: false }))

      expect(failure._tag).toBe('OfficialEliPdfUnavailable')
    }),
  )
})
