import type { ProcessGuideStage } from '@inzpro/api-contracts/modules/qualification-process/responses'
import {
  oralExamProcessStageCode,
  passedStageDateTiming,
} from '@inzpro/domain/modules/qualification-process/process-stage'
import { Badge } from '@inzpro/ui/components/badge'
import { Button } from '@inzpro/ui/components/button'
import { Card, CardContent } from '@inzpro/ui/components/card'
import { RichText } from '@inzpro/ui/components/rich-text'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { formatDate } from '@inzpro/utils/date'
import { cx } from 'tailwind-variants'
import { ExternalLink } from '~platform/components/ExternalLink'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

import { processStagePhaseLabels } from '../utils'
import { OralExamDateDialog } from './OralExamDateDialog'
import { StageDateDetails } from './StageDateDetails'

type ProcessStageCardProps = { stage: ProcessGuideStage; number: number }

export const ProcessStageCard = ({ stage, number }: ProcessStageCardProps) => (
  <Card
    size="sm"
    className={cx(stage.date?.timing === passedStageDateTiming && 'opacity-75')}
  >
    <CardContent className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Badge
          variant="secondary"
          size="sm"
        >
          {processStagePhaseLabels[stage.phase]}
        </Badge>
        <h2 className="text-lg font-semibold">
          {number}. {stage.name}
        </h2>
        <StageDateDetails date={stage.date} />
        {stage.code === oralExamProcessStageCode && <OralExamDateAction />}
      </div>
      <RichText
        content={stage.description.content}
        assets={stage.description.assets}
      />
      <p className="text-muted-foreground text-xs">
        <ExternalLink
          className="underline underline-offset-4"
          href={stage.sourceUrl}
        >
          Źródło opisu
        </ExternalLink>
        {', sprawdzono '}
        <time dateTime={stage.checkedAt}>{formatDate(stage.checkedAt)}</time>
      </p>
    </CardContent>
  </Card>
)

export const ProcessStageCardSkeleton = () => (
  <Card size="sm">
    <CardContent className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-5 w-20 rounded-full" />
        <TextSkeleton
          size="lg"
          className="w-56 max-w-full"
        />
        <TextSkeleton
          size="sm"
          className="w-32"
        />
      </div>
      <TextSkeleton lines={3} />
    </CardContent>
  </Card>
)

const OralExamDateAction = () => {
  const { selectedPath } = onboardedRouteApi.useRouteContext()

  return (
    <OralExamDateDialog
      trigger={
        <Button
          variant="outline"
          size="sm"
          className="self-start"
        >
          {selectedPath.goal.oralExamDate === null
            ? 'Ustaw swój termin egzaminu ustnego'
            : 'Zmień swój termin egzaminu ustnego'}
        </Button>
      }
    />
  )
}
