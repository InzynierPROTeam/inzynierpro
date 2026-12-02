import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import {
  formalitiesProcessStagePhase,
  oralExamProcessStageCode,
  ProcessStageCode,
  ProcessStageId,
  writtenExamProcessStageCode,
} from '@inzpro/domain/modules/qualification-process/process-stage'
import { DateTime, Option } from 'effect'
import { describe, expect, test } from 'vitest'

import {
  buildProcessGuide,
  publishedOralExamWindow,
  stageDateTimingOn,
} from './process-guide.rules.js'
import type { ProcessStage, PublishedStageDate } from './process-stage.model.js'

const myDistrict = DistrictChamberId.make('51000000-0000-4000-8000-000000000001')
const otherDistrict = DistrictChamberId.make('51000000-0000-4000-8000-000000000002')

const day = (value: string) => DateTime.makeUnsafe(`${value}T00:00:00.000+01:00`)

const stage = (index: number, code: string): ProcessStage => ({
  id: ProcessStageId.make(`99000000-0000-4000-8000-00000000000${index}`),
  code: ProcessStageCode.make(code),
  name: code,
  phase: formalitiesProcessStagePhase,
  description: { version: 1, doc: { type: 'doc', content: [{ type: 'paragraph' }] } },
  sourceUrl: 'https://example.com/stage',
  checkedAt: day('2026-11-01'),
})

const documents = stage(1, 'practice-documents')
const application = stage(2, 'application')
const fee = stage(3, 'exam-fee')
const written = stage(4, writtenExamProcessStageCode)
const oral = stage(5, oralExamProcessStageCode)
const decision = stage(6, 'licence-decision')

const dateOf = (
  target: ProcessStage,
  overrides: Partial<PublishedStageDate> = {},
): PublishedStageDate => ({
  stageId: target.id,
  districtChamberId: Option.none(),
  startsAt: day('2027-01-10'),
  endsAt: Option.none(),
  isConfirmed: true,
  sourceUrl: 'https://example.com/shared',
  checkedAt: day('2026-11-20'),
  ...overrides,
})

const guide = (
  dates: ReadonlyArray<PublishedStageDate>,
  {
    now = day('2026-12-01'),
    districtChamberId = Option.some(myDistrict),
    oralExamDate = Option.none<DateTime.Utc>(),
  } = {},
) =>
  buildProcessGuide({
    schedule: { stages: [documents, application, fee, written, oral, decision], dates },
    writtenExam: { writtenAt: day('2027-05-21'), isConfirmed: false },
    oralExamDate,
    districtChamberId,
    now,
  })

const dateFor = (result: ReturnType<typeof guide>, target: ProcessStage) =>
  Option.getOrNull(result.stages.find(entry => entry.id === target.id)?.date ?? Option.none())

describe('stage dates', () => {
  test('a district date overrides the shared date and other districts are ignored', () => {
    const result = guide([
      dateOf(application),
      dateOf(application, {
        districtChamberId: Option.some(myDistrict),
        startsAt: day('2027-01-20'),
        sourceUrl: 'https://example.com/district',
      }),
      dateOf(fee, { districtChamberId: Option.some(otherDistrict) }),
    ])

    expect(dateFor(result, application)).toMatchObject({
      scope: 'district',
      startsAt: day('2027-01-20'),
      source: Option.some({ url: 'https://example.com/district', checkedAt: day('2026-11-20') }),
    })
    expect(dateFor(result, fee)).toBeNull()
  })

  test('without a district chamber the shared date is used', () => {
    const result = guide(
      [dateOf(application), dateOf(application, { districtChamberId: Option.some(myDistrict) })],
      { districtChamberId: Option.none() },
    )

    expect(dateFor(result, application)).toMatchObject({
      scope: 'shared',
      source: Option.some({ url: 'https://example.com/shared', checkedAt: day('2026-11-20') }),
    })
  })

  test('the written exam date comes from the exam session and ignores published dates', () => {
    const result = guide([dateOf(written, { startsAt: day('2027-03-01') })])

    expect(dateFor(result, written)).toEqual({
      scope: 'exam-session',
      startsAt: day('2027-05-21'),
      endsAt: Option.none(),
      isConfirmed: false,
      timing: 'upcoming',
      source: Option.none(),
    })
  })

  test('ranges and unconfirmed dates are kept and a stage without a date stays without one', () => {
    const result = guide([
      dateOf(fee, { endsAt: Option.some(day('2027-02-10')), isConfirmed: false }),
    ])

    expect(dateFor(result, fee)).toMatchObject({
      endsAt: Option.some(day('2027-02-10')),
      isConfirmed: false,
    })
    expect(dateFor(result, documents)).toBeNull()
    expect(dateFor(result, decision)).toBeNull()
  })
})

describe('oral exam date', () => {
  const window = dateOf(oral, {
    districtChamberId: Option.some(myDistrict),
    startsAt: day('2027-05-24'),
    endsAt: Option.some(day('2027-06-07')),
  })

  test('without a personal oral date the published oral window is shown', () => {
    expect(dateFor(guide([window]), oral)).toMatchObject({
      scope: 'district',
      startsAt: day('2027-05-24'),
      endsAt: Option.some(day('2027-06-07')),
    })
  })

  test('a personal oral date replaces the published oral window as your date', () => {
    const result = guide([window], { oralExamDate: Option.some(day('2027-05-28')) })

    expect(dateFor(result, oral)).toEqual({
      scope: 'personal',
      startsAt: day('2027-05-28'),
      endsAt: Option.none(),
      isConfirmed: true,
      timing: 'upcoming',
      source: Option.none(),
    })
  })

  test('a personal oral date is shown even when no window is published', () => {
    const result = guide([], { oralExamDate: Option.some(day('2027-05-28')) })

    expect(dateFor(result, oral)?.scope).toBe('personal')
    expect(dateFor(result, application)).toBeNull()
  })
})

describe('calendar position', () => {
  test.each([
    { now: '2027-01-09', timing: 'upcoming' },
    { now: '2027-01-10', timing: 'ongoing' },
    { now: '2027-01-15', timing: 'ongoing' },
    { now: '2027-01-31', timing: 'ongoing' },
    { now: '2027-02-01', timing: 'passed' },
  ])('a range is $timing on $now in Warsaw', ({ now, timing }) => {
    const timingOf = stageDateTimingOn(day(now))

    expect(timingOf({ startsAt: day('2027-01-10'), endsAt: Option.some(day('2027-01-31')) })).toBe(
      timing,
    )
  })

  test('a single date is ongoing for its whole Warsaw day', () => {
    const lateEvening = DateTime.makeUnsafe('2027-01-10T22:30:00.000Z')

    expect(
      stageDateTimingOn(lateEvening)({ startsAt: day('2027-01-10'), endsAt: Option.none() }),
    ).toBe('ongoing')
    expect(
      stageDateTimingOn(DateTime.makeUnsafe('2027-01-10T23:30:00.000Z'))({
        startsAt: day('2027-01-10'),
        endsAt: Option.none(),
      }),
    ).toBe('passed')
  })

  test.each([
    { now: '2026-12-01', position: 1 },
    { now: '2027-01-20', position: 1 },
    { now: '2027-02-01', position: 3 },
    { now: '2027-06-01', position: 4 },
  ])('you are here before stage $position on $now', ({ now, position }) => {
    const result = guide([dateOf(application, { endsAt: Option.some(day('2027-01-31')) })], {
      now: day(now),
    })

    expect(result.currentPosition).toBe(position)
  })

  test('passed and upcoming labels never depend on anything but the calendar', () => {
    const result = guide([dateOf(application, { startsAt: day('2026-11-01') })])

    expect(dateFor(result, application)?.timing).toBe('passed')
    expect(dateFor(result, written)?.timing).toBe('upcoming')
    expect(result.currentPosition).toBe(3)
  })

  test('without any date you are at the start', () => {
    const result = buildProcessGuide({
      schedule: { stages: [documents, decision], dates: [] },
      writtenExam: { writtenAt: day('2027-05-21'), isConfirmed: true },
      oralExamDate: Option.none(),
      districtChamberId: Option.none(),
      now: day('2026-12-01'),
    })

    expect(result.currentPosition).toBe(0)
  })
})

describe('oral exam window', () => {
  const schedule = (dates: ReadonlyArray<PublishedStageDate>) => ({
    stages: [written, oral, decision],
    dates,
  })

  test('the district oral window overrides the shared one', () => {
    const shared = dateOf(oral, { endsAt: Option.some(day('2027-06-30')) })

    const district = dateOf(oral, {
      districtChamberId: Option.some(myDistrict),
      endsAt: Option.some(day('2027-06-20')),
    })

    expect(publishedOralExamWindow(schedule([shared, district]), Option.some(myDistrict))).toEqual(
      Option.some(district),
    )
    expect(
      publishedOralExamWindow(schedule([shared, district]), Option.some(otherDistrict)),
    ).toEqual(Option.some(shared))
  })

  test('there is no oral window without a published oral stage date', () => {
    expect(publishedOralExamWindow(schedule([dateOf(written)]), Option.some(myDistrict))).toEqual(
      Option.none(),
    )
  })
})
