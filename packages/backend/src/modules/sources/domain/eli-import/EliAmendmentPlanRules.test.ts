import { describe, expect, it } from '@effect/vitest'
import { Option } from 'effect'

import { actId, amendingId, baseText, metadata } from '../../testing/EliSamples.js'
import { address, day } from '../../testing/SourceSamples.js'
import {
  amendingActCandidates,
  applyAmendments,
  type PlannedAmendment,
  planAmendingAct,
  startingText,
} from './EliAmendmentPlanRules.js'
import { type EliAmendingArticle, repealUnit } from './EliAmendmentRules.js'
import type { EliMetadata } from './EliPublication.js'

const baseStateDate = day('2024-01-01')

const repeal = (value: string, point = 'pint_1'): EliAmendingArticle['points'][number] => ({
  point,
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

const change = (fields: Partial<EliMetadata> = {}) =>
  metadata({
    identifier: amendingId,
    documentIdentifier: amendingId,
    promulgatedAt: day('2025-01-10'),
    amendedActs: [{ id: actId, date: Option.some(day('2025-02-01')) }],
    ...fields,
  })

const plan = (input: {
  readonly articles?: ReadonlyArray<EliAmendingArticle>
  readonly requested?: ReadonlyArray<string>
  readonly stateDate?: string
}) =>
  planAmendingAct({
    metadata: change(),
    articles: input.articles ?? [amending()],
    requested: input.requested,
    document: metadata(),
    baseStateDate,
    stateDate: day(input.stateDate ?? '2025-06-01'),
  })

const planned = (point: EliAmendingArticle['points'][number], date: string): PlannedAmendment => ({
  metadata: change(),
  article: '1',
  point,
  date: day(date),
})

describe('startingText', () => {
  it('is empty before the date of the base', () => {
    const start = startingText(baseText(), day('2023-06-01'))

    expect(start.sections).toEqual([])
    expect(start.warnings.map(warning => warning.reason)).toEqual(['stateDateBeforeBase'])
  })

  it('warns about a base without HTML and keeps its text', () => {
    const start = startingText(baseText({ hasHtml: false }), day('2025-06-01'))

    expect(start.sections).toHaveLength(2)
    expect(start.warnings.map(warning => warning.reason)).toEqual(['baseHtmlUnavailable'])
  })
})

describe('amendingActCandidates', () => {
  it('takes the discovered acts with a date after the base or with none', () => {
    const [earlier, undated] = [actId, amendingId]

    const document = metadata({
      amendments: [
        { id: earlier, date: Option.some(day('2023-01-01')) },
        { id: undated, date: Option.none() },
      ],
    })

    expect(
      amendingActCandidates(document, { mode: 'by_date', stateDate: '2025-06-01' }, baseStateDate),
    ).toEqual([undated])
  })

  it('takes each listed act once', () => {
    expect(
      amendingActCandidates(
        metadata(),
        {
          mode: 'listed',
          stateDate: '2025-06-01',
          provisions: [
            { identifier: amendingId, article: '1' },
            { identifier: amendingId, article: '2' },
          ],
        },
        baseStateDate,
      ),
    ).toEqual([amendingId])
  })
})

describe('planAmendingAct', () => {
  it('plans the points in force with the date of the act', () => {
    const result = Option.getOrThrow(plan({}))

    expect(result.provisions).toEqual([`${amendingId} art.1`])
    expect(result.amendments.map(amendment => amendment.date)).toEqual([day('2025-02-01')])
    expect(result.date).toEqual(day('2025-02-01'))
    expect(result.warnings).toEqual([])
  })

  it('leaves out an act that is not yet in force', () => {
    expect(plan({ stateDate: '2025-01-15' })).toEqual(Option.none())
  })

  it('warns about a requested article that the act does not have', () => {
    const result = Option.getOrThrow(plan({ requested: ['7'] }))

    expect(result.amendments).toEqual([])
    expect(result.warnings.map(warning => warning.reason)).toEqual(['articleUnavailable'])
  })

  it('takes the date of the commencement exception that covers the point', () => {
    const result = plan({
      articles: [
        amending({ commencements: [{ point: 'pint_1', date: Option.some(day('2025-07-01')) }] }),
      ],
    })

    expect(result).toEqual(Option.none())
  })
})

describe('applyAmendments', () => {
  it('applies in the order of the effective dates and records each changed unit', () => {
    const applied = applyAmendments(baseText().sections, [
      planned(repeal('art:2', 'pint_2'), '2025-03-01'),
      planned(repeal('art:1'), '2025-02-01'),
    ])

    expect(applied.changes.map(item => [item.point, item.address])).toEqual([
      ['pint_1', 'art:1'],
      ['pint_2', 'art:2'],
    ])
    expect(applied.warnings).toEqual([])
  })

  it('warns about an instruction it cannot apply and keeps the text', () => {
    const { sections } = baseText()
    const applied = applyAmendments(sections, [planned(repeal('art:9'), '2025-02-01')])

    expect(applied.sections).toBe(sections)
    expect(applied.changes).toEqual([])
    expect(applied.warnings).toHaveLength(1)
  })
})
