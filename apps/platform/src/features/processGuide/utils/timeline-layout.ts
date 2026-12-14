import type {
  ProcessGuideResponse,
  ProcessGuideStage,
} from '@inzpro/api-contracts/modules/qualification-process/responses'
import { ongoingStageDateTiming } from '@inzpro/domain/modules/qualification-process/process-stage'
import { getDaysUntil } from '@inzpro/utils/date'

export const stageEntry = 'stage'
export const todayEntry = 'today'

const basePeriodSpan = 44
const periodSpanPerRootDay = 8
const gapPerRootDay = 5
const middleProgress = 0.5

const edgePadding = 128
const sessionCapOffset = 72
const stageLabelWidth = 120
const todayLabelWidth = 64
const minimumPeriodSpan = 64
const maximumPeriodSpan = 144
const minimumGap = 4
const maximumGap = 64
const unknownGapDays = 7

type StageTimelineEntry = {
  kind: typeof stageEntry
  stage: ProcessGuideStage
  number: number
  centerX: number
  width: number
  span: number
}

type TodayTimelineEntry = { kind: typeof todayEntry; centerX: number; width: number }

export type TimelineEntry = StageTimelineEntry | TodayTimelineEntry

export type TimelineLayout = {
  width: number
  todayX: number
  previousSessionX: number
  nextSessionX: number
  entries: ReadonlyArray<TimelineEntry>
}

type TimelineSlot = {
  entry: Omit<StageTimelineEntry, 'centerX'> | Omit<TodayTimelineEntry, 'centerX'>
  from: string | null
  to: string | null
}

const clamp = (value: number, minimum: number, maximum: number) =>
  Math.min(maximum, Math.max(minimum, value))

const periodSpanOf = (days: number) =>
  clamp(
    basePeriodSpan + Math.sqrt(days) * periodSpanPerRootDay,
    minimumPeriodSpan,
    maximumPeriodSpan,
  )

const gapBetween = (previous: TimelineSlot, next: TimelineSlot) => {
  const days =
    previous.to === null || next.from === null
      ? unknownGapDays
      : Math.max(0, getDaysUntil(next.from, previous.to))

  return minimumGap + Math.min(Math.sqrt(days) * gapPerRootDay, maximumGap - minimumGap)
}

const stageSlot = (stage: ProcessGuideStage, index: number): TimelineSlot => {
  const { date } = stage

  const span =
    date === null || date.endsAt === null
      ? 0
      : periodSpanOf(Math.max(0, getDaysUntil(date.endsAt, date.startsAt)))

  return {
    entry: {
      kind: stageEntry,
      stage,
      number: index + 1,
      width: Math.max(stageLabelWidth, span),
      span,
    },
    from: date?.startsAt ?? null,
    to: date === null ? null : (date.endsAt ?? date.startsAt),
  }
}

const todaySlot = (today: string): TimelineSlot => ({
  entry: { kind: todayEntry, width: todayLabelWidth },
  from: today,
  to: today,
})

const progressThrough = (stage: ProcessGuideStage, today: string) => {
  const { date } = stage

  if (date === null || date.endsAt === null) {
    return middleProgress
  }

  const total = getDaysUntil(date.endsAt, date.startsAt)

  return total <= 0 ? middleProgress : clamp(getDaysUntil(today, date.startsAt) / total, 0, 1)
}

export const layoutProcessTimeline = ({
  stages,
  currentPosition,
  today,
}: Pick<ProcessGuideResponse, 'stages' | 'currentPosition' | 'today'>): TimelineLayout => {
  const currentStage = stages.at(currentPosition)

  const ongoingStage =
    currentStage?.date?.timing === ongoingStageDateTiming ? currentStage : undefined

  const slots = stages.map(stageSlot)

  if (ongoingStage === undefined) {
    slots.splice(currentPosition, 0, todaySlot(today))
  }

  let cursor = edgePadding

  const entries: Array<TimelineEntry> = slots.map((slot, index) => {
    const previous = slots[index - 1]
    cursor += previous === undefined ? 0 : gapBetween(previous, slot)
    const centerX = cursor + slot.entry.width / 2
    cursor = centerX + slot.entry.width / 2

    return { ...slot.entry, centerX }
  })

  const width = cursor + edgePadding
  const ongoingEntry = ongoingStage === undefined ? undefined : entries[currentPosition]

  const todayX =
    ongoingStage === undefined || ongoingEntry?.kind !== stageEntry
      ? (entries.find(entry => entry.kind === todayEntry)?.centerX ?? 0)
      : ongoingEntry.centerX -
        ongoingEntry.span / 2 +
        ongoingEntry.span * progressThrough(ongoingStage, today)

  if (ongoingStage !== undefined) {
    entries.splice(currentPosition + 1, 0, {
      kind: todayEntry,
      centerX: todayX,
      width: todayLabelWidth,
    })
  }

  return {
    width,
    todayX,
    previousSessionX: sessionCapOffset,
    nextSessionX: width - sessionCapOffset,
    entries,
  }
}
