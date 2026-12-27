import { describe, expect, it } from '@effect/vitest'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { DateTime, Option, Schema } from 'effect'
import { ProcessStage, type PublishedStageDate } from '~backend/modules/qualifications/public.js'

import * as LearnerFixtures from '../testing/LearnerFixtures.js'
import * as ProcessGuidePolicy from './ProcessGuidePolicy.js'

const at = (value: string) => DateTime.makeUnsafe(value)
const district = DistrictChamberId.make(LearnerFixtures.uuid(1))

const stage = (number: number, code: string) =>
  Schema.decodeSync(ProcessStage)({
    id: LearnerFixtures.uuid(10 + number),
    code,
    name: code,
    phase: 'formalities',
    description: paragraphs(code),
    sourceUrl: 'https://example.com',
    checkedAt: '2026-01-01T00:00:00.000Z',
  })

const stages = [
  stage(1, 'application'),
  stage(2, 'written-exam'),
  stage(3, 'oral-exam'),
  stage(4, 'licence'),
]

const published = (
  number: number,
  startsAt: string,
  districtChamberId = Option.none<DistrictChamberId>(),
): PublishedStageDate => ({
  stageId: stages[number - 1]!.id,
  districtChamberId,
  startsAt: at(startsAt),
  endsAt: Option.none(),
  isConfirmed: false,
  sourceUrl: 'https://example.com/date',
  checkedAt: at('2026-01-02T00:00:00.000Z'),
  changedAt: Option.none(),
})

const guide = ({
  now,
  oralExamDate = Option.none<DateTime.Utc>(),
  districtChamberId = Option.none<DistrictChamberId>(),
}: {
  now: string
  oralExamDate?: Option.Option<DateTime.Utc>
  districtChamberId?: Option.Option<DistrictChamberId>
}) =>
  ProcessGuidePolicy.buildProcessGuide({
    schedule: {
      stages,
      removedDistrictDates: [],
      dates: [
        published(1, '2027-03-01T10:00:00.000Z'),
        published(1, '2027-03-05T10:00:00.000Z', Option.some(district)),
        published(3, '2027-06-01T10:00:00.000Z'),
      ],
    },
    writtenExam: { writtenAt: at('2027-05-21T08:00:00.000Z'), isConfirmed: true },
    oralExamDate,
    districtChamberId,
    now: at(now),
  })

const summary = ({ stages: listed }: ReturnType<typeof guide>) =>
  listed.map(listedStage =>
    Option.getOrNull(
      Option.map(listedStage.date, date => [
        date.scope,
        DateTime.formatIso(date.startsAt).slice(0, 10),
        date.isConfirmed,
        date.timing,
      ]),
    ),
  )

describe('ProcessGuidePolicy', () => {
  it('dates each stage from the shared calendar and the exam session', () => {
    expect(summary(guide({ now: '2027-05-21T20:00:00.000Z' }))).toEqual([
      ['shared', '2027-03-01', false, 'passed'],
      ['exam-session', '2027-05-21', true, 'ongoing'],
      ['shared', '2027-06-01', false, 'upcoming'],
      null,
    ])
  })

  it('prefers the date of the district chamber and the own oral date of the learner', () => {
    const personal = guide({
      now: '2027-01-01T00:00:00.000Z',
      districtChamberId: Option.some(district),
      oralExamDate: Option.some(at('2027-07-07T09:00:00.000Z')),
    })

    expect(summary(personal)).toEqual([
      ['district', '2027-03-05', false, 'upcoming'],
      ['exam-session', '2027-05-21', true, 'upcoming'],
      ['personal', '2027-07-07', true, 'upcoming'],
      null,
    ])
  })

  it.each([
    { now: '2027-01-01T00:00:00.000Z', position: 0 },
    { now: '2027-03-02T00:00:00.000Z', position: 1 },
    { now: '2027-05-22T00:00:00.000Z', position: 2 },
    { now: '2027-12-01T00:00:00.000Z', position: 3 },
  ])('places the learner at $position on $now', ({ now, position }) => {
    expect(guide({ now }).currentPosition).toBe(position)
  })

  it.each([
    { now: '2027-03-27T22:59:59.000Z', timing: 'upcoming' },
    { now: '2027-03-27T23:00:00.000Z', timing: 'ongoing' },
    { now: '2027-03-29T21:59:59.000Z', timing: 'ongoing' },
    { now: '2027-03-29T22:00:00.000Z', timing: 'passed' },
  ])('counts whole Warsaw days across the clock change: $now is $timing', ({ now, timing }) => {
    const range = {
      startsAt: at('2027-03-28T12:00:00.000Z'),
      endsAt: Option.some(at('2027-03-29T12:00:00.000Z')),
    }

    expect(ProcessGuidePolicy.stageDateTimingOn(at(now))(range)).toBe(timing)
  })

  const dayOfYear = Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 500 }))

  const positionAfter = (days: number) =>
    guide({ now: DateTime.formatIso(DateTime.add(at('2027-01-01T00:00:00.000Z'), { days })) })
      .currentPosition

  it.prop('never moves the learner back as time passes', [dayOfYear, dayOfYear], ([a, b]) => {
    expect(positionAfter(Math.min(a, b))).toBeLessThanOrEqual(positionAfter(Math.max(a, b)))
  })
})

describe('a changed stage date', () => {
  const isChangedOn = (now: string) => {
    const { stages: listed } = ProcessGuidePolicy.buildProcessGuide({
      schedule: {
        stages,
        dates: [
          {
            ...published(1, '2027-03-01T10:00:00.000Z'),
            changedAt: Option.some(at('2027-01-10T12:00:00.000Z')),
          },
        ],
        removedDistrictDates: [],
      },
      writtenExam: { writtenAt: at('2027-05-21T08:00:00.000Z'), isConfirmed: true },
      oralExamDate: Option.none(),
      districtChamberId: Option.none(),
      now: at(now),
    })

    return listed.map(listedStage =>
      Option.getOrNull(Option.map(listedStage.date, date => date.isChanged)),
    )
  }

  it('is marked for seven days', () => {
    expect(isChangedOn('2027-01-17T12:00:00.000Z')).toEqual([true, false, null, null])
    expect(isChangedOn('2027-01-17T12:00:00.001Z')).toEqual([false, false, null, null])
  })
})

describe('a removed district date', () => {
  const isChangedFor = (now: string, removedStartsAt: string) => {
    const { stages: listed } = ProcessGuidePolicy.buildProcessGuide({
      schedule: {
        stages,
        dates: [published(1, '2027-03-01T10:00:00.000Z')],
        removedDistrictDates: [
          {
            ...published(1, removedStartsAt, Option.some(district)),
            removedAt: Option.some(at('2027-01-10T12:00:00.000Z')),
          },
        ],
      },
      writtenExam: { writtenAt: at('2027-05-21T08:00:00.000Z'), isConfirmed: true },
      oralExamDate: Option.none(),
      districtChamberId: Option.some(district),
      now: at(now),
    })

    return Option.getOrNull(Option.map(listed[0]!.date, date => date.isChanged))
  }

  it('marks the shared date that replaced it for seven days', () => {
    expect(isChangedFor('2027-01-17T12:00:00.000Z', '2027-03-05T10:00:00.000Z')).toBe(true)
    expect(isChangedFor('2027-01-17T12:00:00.001Z', '2027-03-05T10:00:00.000Z')).toBe(false)
  })

  it('leaves an identical shared date unmarked', () => {
    expect(isChangedFor('2027-01-11T12:00:00.000Z', '2027-03-01T10:00:00.000Z')).toBe(false)
  })
})
