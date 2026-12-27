import type {
  ProcessGuideResponse,
  ProcessGuideStage,
} from '@inzpro/api-contracts/modules/qualification-process/responses'
import {
  ongoingStageDateTiming,
  passedStageDateTiming,
} from '@inzpro/domain/modules/qualification-process/process-stage'
import { Badge } from '@inzpro/ui/components/badge'
import { Popover, PopoverContent, PopoverTrigger } from '@inzpro/ui/components/popover'
import { ProgressiveBlur } from '@inzpro/ui/components/progressive-blur'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import {
  Timeline,
  TimelineItem,
  TimelineMarker,
  TimelineTime,
  TimelineTitle,
} from '@inzpro/ui/components/timeline'
import { formatDate } from '@inzpro/utils/date'
import { cx } from 'tailwind-variants'

import { useScrollCenteredOn } from '../hooks/useScrollCenteredOn'
import { formatStageDate } from '../utils/stages'
import { layoutProcessTimeline, type TimelineLayout, todayEntry } from '../utils/timeline-layout'
import { ProcessStageDetails } from './ProcessStageDetails'

type ProcessGuideTimelineProps = Pick<ProcessGuideResponse, 'stages' | 'currentPosition' | 'today'>

const frameClassName = 'relative h-36 [--timeline-axis:3rem]'

export const ProcessGuideTimeline = ({
  stages,
  currentPosition,
  today,
}: ProcessGuideTimelineProps) => {
  const layout = layoutProcessTimeline({ stages, currentPosition, today })
  const scrollerRef = useScrollCenteredOn(layout.todayX)

  return (
    <div className="relative">
      <div
        ref={scrollerRef}
        className="scrollbar-hidden overflow-x-auto"
      >
        <Timeline
          orientation="horizontal"
          loop={false}
          aria-label="Etapy uzyskania uprawnień"
          className={frameClassName}
          style={{ width: layout.width }}
        >
          <TimelineAxis layout={layout} />
          <SessionCap
            label="Poprzednia sesja"
            x={layout.previousSessionX}
          />
          <SessionCap
            label="Następna sesja"
            x={layout.nextSessionX}
          />
          {layout.entries.map(entry =>
            entry.kind === todayEntry ? (
              <TodayItem
                key="today"
                today={today}
                x={entry.centerX}
                width={entry.width}
              />
            ) : (
              <StageItem
                key={entry.stage.id}
                stage={entry.stage}
                number={entry.number}
                x={entry.centerX}
                width={entry.width}
                span={entry.span}
              />
            ),
          )}
        </Timeline>
      </div>
      <ProgressiveBlur
        position="left"
        className="[--progressive-blur-size:4rem]"
      />
      <ProgressiveBlur
        position="right"
        className="[--progressive-blur-size:4rem]"
      />
    </div>
  )
}

type TimelineAxisProps = { layout: TimelineLayout }

const TimelineAxis = ({ layout }: TimelineAxisProps) => (
  <div
    aria-hidden
    className="bg-border absolute inset-x-0 top-(--timeline-axis) h-0.5 -translate-y-1/2"
  >
    <div
      className="bg-primary/40 h-full"
      style={{ width: layout.todayX }}
    />
  </div>
)

type SessionCapProps = { label: string; x: number }

const SessionCap = ({ label, x }: SessionCapProps) => (
  <div
    aria-hidden
    className="absolute top-[calc(var(--timeline-axis)-0.25rem)] flex w-24 -translate-x-1/2 flex-col items-center gap-2 opacity-60"
    style={{ left: x }}
  >
    <span className="border-muted-foreground bg-background size-2 rounded-full border" />
    <span className="text-muted-foreground text-xs">{label}</span>
  </div>
)

type TodayItemProps = { today: ProcessGuideResponse['today']; x: number; width: number }

const TodayItem = ({ today, x, width }: TodayItemProps) => (
  <TimelineItem
    value="today"
    status="current"
    className="absolute top-[calc(var(--timeline-axis)-1.875rem)] -translate-x-1/2 gap-1"
    style={{ left: x, width }}
  >
    <TimelineTitle className="text-primary text-xs font-semibold">Tu jesteś</TimelineTitle>
    <TimelineMarker className="h-5 w-0.5 rounded-none border-0" />
    <TimelineTime
      dateTime={today}
      className="sr-only"
    >
      {formatDate(today)}
    </TimelineTime>
  </TimelineItem>
)

type StageItemProps = {
  stage: ProcessGuideStage
  number: number
  x: number
  width: number
  span: number
}

const StageItem = ({ stage, number, x, width, span }: StageItemProps) => {
  const { date } = stage

  return (
    <TimelineItem
      value={stage.id}
      status={date?.timing === passedStageDateTiming ? 'complete' : 'upcoming'}
      className="absolute top-[calc(var(--timeline-axis)-0.625rem)] -translate-x-1/2"
      style={{ left: x, width }}
    >
      <Popover>
        <PopoverTrigger
          render={
            <button
              type="button"
              className="focus-visible:ring-ring/50 flex w-full flex-col items-center gap-2 rounded-xl p-1 outline-none focus-visible:ring-3"
            />
          }
        >
          <TimelineMarker
            className={cx(
              'h-3',
              span === 0 && 'w-3',
              date === null && 'border-dashed',
              date?.timing === ongoingStageDateTiming && 'border-primary bg-primary/30',
            )}
            style={span === 0 ? undefined : { width: span }}
          />
          <TimelineTitle className="line-clamp-2 text-center text-xs">
            {number}. {stage.name}
          </TimelineTitle>
          {date === null ? (
            <TimelineTime className="text-center">Termin nieznany</TimelineTime>
          ) : (
            <TimelineTime
              dateTime={date.startsAt}
              className="text-center"
            >
              {formatStageDate(date)}
            </TimelineTime>
          )}
          {date?.isChanged && (
            <Badge
              variant="outline-primary"
              size="sm"
            >
              zmieniony
            </Badge>
          )}
        </PopoverTrigger>
        <PopoverContent className="max-h-96 w-96 overflow-y-auto">
          <ProcessStageDetails
            stage={stage}
            number={number}
          />
        </PopoverContent>
      </Popover>
    </TimelineItem>
  )
}

export const ProcessGuideTimelineSkeleton = () => (
  <div
    aria-hidden
    className="overflow-x-hidden"
  >
    <div className={frameClassName}>
      <div className="bg-border absolute inset-x-0 top-(--timeline-axis) h-0.5 -translate-y-1/2" />
      {['left-[12%]', 'left-[42%]', 'left-[72%]'].map(position => (
        <div
          key={position}
          className={cx(
            'absolute top-[calc(var(--timeline-axis)-0.625rem)] flex w-30 -translate-x-1/2 flex-col items-center gap-2 p-1',
            position,
          )}
        >
          <Skeleton className="size-3 rounded-full" />
          <TextSkeleton
            size="xs"
            className="w-28"
          />
          <TextSkeleton
            size="xs"
            className="w-20"
          />
        </div>
      ))}
    </div>
  </div>
)
