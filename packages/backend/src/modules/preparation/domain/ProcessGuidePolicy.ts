import type { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import {
  changedStageDateDays,
  districtStageDateScope,
  examSessionStageDateScope,
  ongoingStageDateTiming,
  oralExamProcessStageCode,
  passedStageDateTiming,
  personalStageDateScope,
  ProcessGuidePosition,
  sharedStageDateScope,
  type StageDateTiming,
  upcomingStageDateTiming,
  writtenExamProcessStageCode,
} from '@inzpro/domain/modules/qualification-process/process-stage'
import { warsawStartOfDay } from '@inzpro/utils/date'
import { Array as Arr, DateTime, Option } from 'effect'
import type {
  ProcessSchedule,
  ProcessStage,
  PublishedStageDate,
  RemovedStageDate,
} from '~backend/modules/qualifications/public.js'

import type { ProcessGuideStage, StageDate } from './ProcessGuide.js'

export type WrittenExamDate = {
  readonly writtenAt: DateTime.Utc
  readonly isConfirmed: boolean
}

export type ProcessGuideInput = {
  readonly schedule: ProcessSchedule
  readonly writtenExam: WrittenExamDate
  readonly oralExamDate: Option.Option<DateTime.Utc>
  readonly districtChamberId: Option.Option<DistrictChamberId>
  readonly now: DateTime.Utc
}

export const stageDateTimingOn =
  (now: DateTime.Utc) =>
  (date: Pick<StageDate, 'startsAt' | 'endsAt'>): StageDateTiming => {
    const today = warsawStartOfDay(now)
    const firstDay = warsawStartOfDay(date.startsAt)
    const lastDay = warsawStartOfDay(Option.getOrElse(date.endsAt, () => date.startsAt))

    if (DateTime.isLessThan(lastDay, today)) {
      return passedStageDateTiming
    }

    return DateTime.isGreaterThan(firstDay, today)
      ? upcomingStageDateTiming
      : ongoingStageDateTiming
  }

const publishedDateFor = (
  stage: ProcessStage,
  dates: ReadonlyArray<PublishedStageDate>,
  districtChamberId: Option.Option<DistrictChamberId>,
): Option.Option<PublishedStageDate> => {
  const stageDates = dates.filter(date => date.stageId === stage.id)

  const districtDate = Option.flatMap(districtChamberId, id =>
    Arr.findFirst(stageDates, date => Option.contains(date.districtChamberId, id)),
  )

  return Option.orElse(districtDate, () =>
    Arr.findFirst(stageDates, date => Option.isNone(date.districtChamberId)),
  )
}

type UndatedStageDate = Omit<StageDate, 'timing'>

const isRecentChange = (changedAt: Option.Option<DateTime.Utc>, now: DateTime.Utc) =>
  Option.exists(changedAt, at =>
    DateTime.isGreaterThanOrEqualTo(at, DateTime.subtract(now, { days: changedStageDateDays })),
  )

const showsOtherValues = (removed: RemovedStageDate, shown: PublishedStageDate) =>
  removed.isConfirmed !== shown.isConfirmed ||
  !DateTime.Equivalence(removed.startsAt, shown.startsAt) ||
  !Option.makeEquivalence(DateTime.Equivalence)(removed.endsAt, shown.endsAt)

const replacesRemovedDistrictDate = (
  shown: PublishedStageDate,
  { schedule, now }: ProcessGuideInput,
) =>
  Option.isNone(shown.districtChamberId) &&
  schedule.removedDistrictDates.some(
    removed =>
      removed.stageId === shown.stageId &&
      isRecentChange(removed.removedAt, now) &&
      showsOtherValues(removed, shown),
  )

const publishedStageDateOf = (
  stage: ProcessStage,
  input: ProcessGuideInput,
): Option.Option<UndatedStageDate> =>
  Option.map(publishedDateFor(stage, input.schedule.dates, input.districtChamberId), date => ({
    scope: Option.isSome(date.districtChamberId) ? districtStageDateScope : sharedStageDateScope,
    startsAt: date.startsAt,
    endsAt: date.endsAt,
    isConfirmed: date.isConfirmed,
    isChanged:
      isRecentChange(date.changedAt, input.now) || replacesRemovedDistrictDate(date, input),
    source: Option.some({ url: date.sourceUrl, checkedAt: date.checkedAt }),
  }))

const stageDateOf = (
  stage: ProcessStage,
  input: ProcessGuideInput,
): Option.Option<UndatedStageDate> => {
  if (stage.code === writtenExamProcessStageCode) {
    return Option.some({
      scope: examSessionStageDateScope,
      startsAt: input.writtenExam.writtenAt,
      endsAt: Option.none(),
      isConfirmed: input.writtenExam.isConfirmed,
      isChanged: false,
      source: Option.none(),
    })
  }

  if (stage.code === oralExamProcessStageCode) {
    return Option.orElse(
      Option.map(input.oralExamDate, startsAt => ({
        scope: personalStageDateScope,
        startsAt,
        endsAt: Option.none(),
        isConfirmed: true,
        isChanged: false,
        source: Option.none(),
      })),
      () => publishedStageDateOf(stage, input),
    )
  }

  return publishedStageDateOf(stage, input)
}

const currentPositionOf = (stages: ReadonlyArray<ProcessGuideStage>): ProcessGuidePosition => {
  const next = stages.findIndex(stage =>
    Option.exists(stage.date, date => date.timing !== passedStageDateTiming),
  )

  const position = next === -1 ? stages.findLastIndex(stage => Option.isSome(stage.date)) + 1 : next

  return ProcessGuidePosition.make(position)
}

export const buildProcessGuide = (input: ProcessGuideInput) => {
  const timingOf = stageDateTimingOn(input.now)

  const stages = input.schedule.stages.map((stage): ProcessGuideStage => ({
    ...stage,
    date: Option.map(stageDateOf(stage, input), date => ({ ...date, timing: timingOf(date) })),
  }))

  return {
    stages,
    today: warsawStartOfDay(input.now),
    currentPosition: currentPositionOf(stages),
  }
}
