import type {
  ChecklistEntry,
  ProcessGuideResponse,
} from '@inzpro/api-contracts/modules/qualification-process/responses'
import { ongoingStageDateTiming } from '@inzpro/domain/modules/qualification-process/process-stage'
import { Badge } from '@inzpro/ui/components/badge'
import { CardDescription } from '@inzpro/ui/components/card'

import { formatStageDate } from '../utils'

type NextStepSummaryProps = Pick<ProcessGuideResponse, 'stages' | 'currentPosition'> & {
  entries: ReadonlyArray<ChecklistEntry>
}

export const NextStepSummary = ({ stages, currentPosition, entries }: NextStepSummaryProps) => {
  const nextStage = stages.at(currentPosition)

  return (
    <div className="flex flex-col gap-3">
      {nextStage === undefined ? (
        <CardDescription>
          Wszystkie terminy w procesie uzyskania uprawnień już minęły.
        </CardDescription>
      ) : (
        <div className="flex flex-col gap-1">
          <h3 className="font-semibold">
            {currentPosition + 1}. {nextStage.name}
          </h3>
          {nextStage.date === null ? (
            <p className="text-muted-foreground text-sm">Termin jeszcze nieznany</p>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm">
                <time dateTime={nextStage.date.startsAt}>{formatStageDate(nextStage.date)}</time>
              </p>
              {nextStage.date.timing === ongoingStageDateTiming && (
                <Badge
                  variant="outline-primary"
                  size="sm"
                >
                  trwa
                </Badge>
              )}
            </div>
          )}
        </div>
      )}
      <p className="text-muted-foreground text-sm">
        Lista formalności: {entries.filter(entry => entry.tickedAt !== null).length}/
        {entries.length}
      </p>
    </div>
  )
}
