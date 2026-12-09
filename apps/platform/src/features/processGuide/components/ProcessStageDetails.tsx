import type { ProcessGuideStage } from '@inzpro/api-contracts/modules/qualification-process/responses'
import { oralExamProcessStageCode } from '@inzpro/domain/modules/qualification-process/process-stage'
import { Badge } from '@inzpro/ui/components/badge'
import { Button } from '@inzpro/ui/components/button'
import { PopoverHeader, PopoverTitle } from '@inzpro/ui/components/popover'
import { RichText } from '@inzpro/ui/components/rich-text'
import { formatDate } from '@inzpro/utils/date'
import { ExternalLink } from '~platform/components/ExternalLink'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

import { processStagePhaseLabels } from '../utils/stages'
import { OralExamDateDialog } from './OralExamDateDialog'
import { StageDateDetails } from './StageDateDetails'

type ProcessStageDetailsProps = { stage: ProcessGuideStage; number: number }

export const ProcessStageDetails = ({ stage, number }: ProcessStageDetailsProps) => (
  <>
    <PopoverHeader className="items-start gap-2">
      <Badge
        variant="secondary"
        size="sm"
      >
        {processStagePhaseLabels[stage.phase]}
      </Badge>
      <PopoverTitle render={<h3 />}>
        {number}. {stage.name}
      </PopoverTitle>
    </PopoverHeader>
    <StageDateDetails date={stage.date} />
    {stage.code === oralExamProcessStageCode && <OralExamDateAction />}
    <RichText
      size="compact"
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
  </>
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
