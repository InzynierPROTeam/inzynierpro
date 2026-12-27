import {
  ProcessGuideStage,
  type StageDate,
} from '@inzpro/api-contracts/modules/qualification-process/responses'
import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { ProcessGuidePosition } from '@inzpro/domain/modules/qualification-process/process-stage'
import { Schema } from 'effect'
import { expect, test } from 'vitest'

import { layoutProcessTimeline, type TimelineEntry } from './timeline-layout'

const stage = (index: number, date: typeof StageDate.Encoded | null) =>
  Schema.decodeSync(ProcessGuideStage)({
    id: `56000000-0000-7000-8000-00000000000${index}`,
    code: `stage-${index}`,
    name: `Etap ${index}`,
    phase: 'formalities',
    description: { content: { version: 1, doc: { type: 'doc', content: [] } }, assets: [] },
    sourceUrl: 'https://example.com/stage',
    checkedAt: '2026-11-26T12:00:00.000Z',
    date,
  })

const dated = (
  startsAt: string,
  endsAt: string | null,
  timing: StageDate['timing'],
): typeof StageDate.Encoded => ({
  scope: 'shared',
  startsAt,
  endsAt,
  isConfirmed: true,
  isChanged: false,
  timing,
  source: null,
})

const today = UtcIsoDateTime.make('2026-11-25T23:00:00.000Z')

const layout = (stages: ReadonlyArray<ProcessGuideStage>, currentPosition: number) =>
  layoutProcessTimeline({
    stages,
    currentPosition: ProcessGuidePosition.make(currentPosition),
    today,
  })

const kinds = (entries: ReadonlyArray<TimelineEntry>) =>
  entries.map(entry => (entry.kind === 'today' ? 'today' : entry.number))

test('today sits between the passed and the upcoming stage', () => {
  const { entries } = layout(
    [
      stage(1, dated('2026-07-12T22:00:00.000Z', null, 'passed')),
      stage(2, dated('2027-01-31T23:00:00.000Z', null, 'upcoming')),
    ],
    1,
  )

  expect(kinds(entries)).toEqual([1, 'today', 2])
})

test('today follows the last stage once every dated stage has passed', () => {
  const { entries } = layout([stage(1, dated('2026-07-12T22:00:00.000Z', null, 'passed'))], 1)

  expect(kinds(entries)).toEqual([1, 'today'])
})

test('today leads when no stage is dated', () => {
  const { entries } = layout([stage(1, null), stage(2, null)], 0)

  expect(kinds(entries)).toEqual(['today', 1, 2])
})

test('today stays inside the ongoing period at its elapsed share', () => {
  const { entries, todayX } = layout(
    [stage(1, dated('2026-11-21T23:00:00.000Z', '2026-11-29T23:00:00.000Z', 'ongoing'))],
    0,
  )

  const period = entries[0]

  expect(kinds(entries)).toEqual([1, 'today'])
  expect(period?.kind === 'stage' && period.span).toBeGreaterThan(0)

  if (period?.kind !== 'stage') {
    throw new Error('Expected the period stage first')
  }

  expect(todayX).toBeCloseTo(period.centerX - period.span / 2 + period.span / 2, 0)
})

test('entries never overlap, however close their dates', () => {
  const { entries } = layout(
    [
      stage(1, dated('2026-11-26T23:00:00.000Z', '2026-11-27T23:00:00.000Z', 'upcoming')),
      stage(2, dated('2026-11-27T23:00:00.000Z', null, 'upcoming')),
      stage(3, dated('2026-11-27T23:00:00.000Z', null, 'upcoming')),
      stage(4, null),
    ],
    0,
  )

  entries.slice(1).forEach((entry, index) => {
    const previous = entries[index]!

    expect(entry.centerX - entry.width / 2).toBeGreaterThanOrEqual(
      previous.centerX + previous.width / 2,
    )
  })
})

test('longer waits get more room, but not in exact proportion', () => {
  const { entries } = layout(
    [
      stage(1, dated('2026-12-01T23:00:00.000Z', null, 'upcoming')),
      stage(2, dated('2026-12-10T23:00:00.000Z', null, 'upcoming')),
      stage(3, dated('2027-12-10T23:00:00.000Z', null, 'upcoming')),
    ],
    0,
  )

  const [, first, second, third] = entries.map(entry => entry.centerX)
  const shortWait = second! - first!
  const longWait = third! - second!

  expect(longWait).toBeGreaterThan(shortWait)
  expect(longWait).toBeLessThan(shortWait * 40)
})

test('the previous and next session caps frame the entries', () => {
  const { entries, previousSessionX, nextSessionX, width } = layout(
    [stage(1, dated('2027-01-31T23:00:00.000Z', null, 'upcoming'))],
    0,
  )

  expect(previousSessionX).toBeLessThan(entries[0]!.centerX - entries[0]!.width / 2)
  expect(nextSessionX).toBeGreaterThan(entries.at(-1)!.centerX + entries.at(-1)!.width / 2)
  expect(nextSessionX).toBeLessThan(width)
})
