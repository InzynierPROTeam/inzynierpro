import type {
  WorkItem,
  WorkSourceDetails,
} from '@inzpro/api-contracts/modules/work-items/responses'
import { assessmentCandidate, workStatusMerged } from '@inzpro/domain/modules/work-items/work-item'
import { Badge } from '@inzpro/ui/components/badge'
import {
  Item,
  ItemActions,
  ItemContent,
  ItemTitle,
  ItemHeader,
  ItemDescription,
} from '@inzpro/ui/components/item'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { joinWithDivider } from '@inzpro/utils/string'
import { m } from '~admin/paraglide/messages.js'
import { formatTime } from '~admin/utils/format-time'

import { label, shortId, isActiveWorkStatus } from '../utils'
import { AssessmentControls } from './AssessmentControls'
import { DevelopCandidate } from './DevelopCandidate'
import { PrivateText } from './PrivateText'
import { RecalledQuestion } from './RecalledQuestion'
import { Revision } from './Revision'
import { SourceActions } from './SourceActions'

type SourceItemProps = {
  source: WorkSourceDetails
  status: WorkItem['status']
  detached: boolean
}

export const SourceItem: React.FC<SourceItemProps> = ({ source, status, detached }) => {
  const locked = status === workStatusMerged
  const active = isActiveWorkStatus(status)

  const context = joinWithDivider(
    [
      source.path,
      source.location && label(source.location),
      source.locationId,
      source.pageUrl,
      source.clientVersion,
      source.examSession,
      source.chamber,
      source.examPart && label(source.examPart),
      source.examDate && formatTime(source.examDate),
    ],
    ' · ',
  )

  return (
    <Item
      render={<article />}
      variant="outline"
      size="lg"
      className="bg-card min-w-0 items-start [overflow-wrap:anywhere]"
    >
      <ItemContent className="gap-3">
        <ItemHeader>
          <ItemTitle
            className="line-clamp-none"
            render={<h3 />}
          >
            {joinWithDivider([label(source.category ?? source.type), shortId(source.id)], ' · ')}
          </ItemTitle>
          {detached && (
            <ItemActions>
              <Badge variant="secondary">{m['work.detachedSource']()}</Badge>
            </ItemActions>
          )}
          {source.attached && active && (
            <ItemActions>
              <SourceActions sourceId={source.id} />
            </ItemActions>
          )}
        </ItemHeader>
        {context && <ItemDescription className="line-clamp-none">{context}</ItemDescription>}
        <PrivateText
          field="comment"
          sourceId={source.id}
          value={source.comment}
          locked={locked}
        />
        <PrivateText
          field="text"
          sourceId={source.id}
          value={source.text}
          locked={locked}
        />
        {source.revisionId && <Revision source={source} />}
        {source.recalls.map(recall => (
          <RecalledQuestion
            key={recall.position}
            recall={recall}
            locked={locked}
          >
            {source.attached && !locked && <AssessmentControls recall={recall} />}
            {source.attached && active && recall.assessment === assessmentCandidate && (
              <DevelopCandidate recall={recall} />
            )}
          </RecalledQuestion>
        ))}
        {source.editorReply && (
          <blockquote className="border-l-2 pl-4">{source.editorReply}</blockquote>
        )}
      </ItemContent>
    </Item>
  )
}

export const SourceItemSkeleton = () => (
  <Item
    variant="outline"
    size="lg"
    className="bg-card min-w-0 items-start"
  >
    <ItemContent>
      <ItemHeader>
        <Skeleton className="h-5 w-44" />
        <Skeleton className="size-8 rounded-full" />
      </ItemHeader>
      <Skeleton className="h-5 w-3/4" />
      <Skeleton className="h-8 w-full" />
      <Skeleton className="h-14 w-full rounded-2xl" />
    </ItemContent>
  </Item>
)
