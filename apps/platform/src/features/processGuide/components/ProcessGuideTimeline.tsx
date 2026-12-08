import type { ProcessGuideResponse } from '@inzpro/api-contracts/modules/qualification-process/responses'
import { formatDate } from '@inzpro/utils/date'
import { MapPin } from 'lucide-react'
import { Fragment } from 'react'

import { ProcessStageCard, ProcessStageCardSkeleton } from './ProcessStageCard'

type ProcessGuideTimelineProps = Pick<ProcessGuideResponse, 'stages' | 'currentPosition' | 'today'>

type YouAreHereProps = Pick<ProcessGuideResponse, 'today'>

const YouAreHere = ({ today }: YouAreHereProps) => (
  <li
    aria-label="Jesteś tutaj"
    className="text-primary flex items-center gap-3 font-semibold"
  >
    <MapPin className="size-5" />
    <span>
      Jesteś tutaj · <time dateTime={today}>{formatDate(today)}</time>
    </span>
    <span className="bg-primary h-px flex-1" />
  </li>
)

export const ProcessGuideTimeline = ({
  stages,
  currentPosition,
  today,
}: ProcessGuideTimelineProps) => (
  <ol className="flex min-w-0 flex-1 flex-col gap-4">
    {stages.map((stage, index) => (
      <Fragment key={stage.id}>
        {index === currentPosition && <YouAreHere today={today} />}
        <li>
          <ProcessStageCard
            stage={stage}
            number={index + 1}
          />
        </li>
      </Fragment>
    ))}
    {currentPosition >= stages.length && <YouAreHere today={today} />}
  </ol>
)

export const ProcessGuideTimelineSkeleton = () => (
  <ol
    aria-hidden
    className="flex min-w-0 flex-1 flex-col gap-4"
  >
    <li>
      <ProcessStageCardSkeleton />
    </li>
    <li>
      <ProcessStageCardSkeleton />
    </li>
    <li>
      <ProcessStageCardSkeleton />
    </li>
  </ol>
)
