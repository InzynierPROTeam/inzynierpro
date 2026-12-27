import type { StageDate } from '@inzpro/api-contracts/modules/qualification-process/responses'
import {
  ongoingStageDateTiming,
  passedStageDateTiming,
} from '@inzpro/domain/modules/qualification-process/process-stage'
import { Badge } from '@inzpro/ui/components/badge'
import { formatDate } from '@inzpro/utils/date'
import { ExternalLink } from '~platform/components/ExternalLink'

import { formatStageDate, stageDateScopeLabels } from '../utils/stages'

type StageDateDetailsProps = { date: StageDate | null }

export const StageDateDetails = ({ date }: StageDateDetailsProps) => {
  if (date === null) {
    return <p className="text-muted-foreground font-medium">Termin jeszcze nieznany</p>
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2">
        <p className="font-semibold">
          <time dateTime={date.startsAt}>{formatStageDate(date)}</time>
        </p>
        {date.isChanged && (
          <Badge
            variant="outline-primary"
            size="sm"
          >
            zmieniony
          </Badge>
        )}
        {!date.isConfirmed && (
          <Badge
            variant="outline"
            size="sm"
          >
            niepotwierdzony
          </Badge>
        )}
        {date.timing === passedStageDateTiming && (
          <Badge
            variant="outline"
            size="sm"
          >
            minął
          </Badge>
        )}
        {date.timing === ongoingStageDateTiming && (
          <Badge
            variant="outline-primary"
            size="sm"
          >
            trwa
          </Badge>
        )}
      </div>
      <p className="text-muted-foreground text-xs">
        {stageDateScopeLabels[date.scope]}
        {date.source !== null && (
          <>
            {' · '}
            <ExternalLink
              className="underline underline-offset-4"
              href={date.source.url}
            >
              Źródło
            </ExternalLink>
            {', sprawdzono '}
            <time dateTime={date.source.checkedAt}>{formatDate(date.source.checkedAt)}</time>
          </>
        )}
      </p>
    </div>
  )
}
