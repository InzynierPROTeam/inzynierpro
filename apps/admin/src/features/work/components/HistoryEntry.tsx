import type { WorkHistoryEntry } from '@inzpro/api-contracts/modules/work-items/responses'
import {
  WorkItemId,
  workEventAssessment,
  workEventAssignment,
  workEventMerged,
  workEventMoved,
  workEventNote,
} from '@inzpro/domain/modules/work-items/work-item'
import { joinWithDivider } from '@inzpro/utils/string'
import { m } from '~admin/paraglide/messages.js'
import { formatTime } from '~admin/utils/format-time'

import { label, shortId } from '../utils'
import { ItemLink } from './ItemLink'

type HistoryEntryProps = { event: WorkHistoryEntry }

export const HistoryEntry: React.FC<HistoryEntryProps> = ({ event }) => {
  const link = event.relatedId && (event.kind === workEventMerged || event.kind === workEventMoved)

  return (
    <li className="flex min-w-0 flex-col gap-1 py-4 text-sm [overflow-wrap:anywhere]">
      <p className="text-muted-foreground">
        {joinWithDivider([formatTime(event.createdAt), event.actor ?? m['work.deleted']()], ' · ')}
      </p>
      <div>
        <strong>{label(event.kind)}</strong>{' '}
        {event.value && (event.kind === workEventNote ? event.value : label(event.value))}{' '}
        {event.kind === workEventAssignment && (event.assignee ?? m['work.unassigned']())}{' '}
        {event.sourceId && shortId(event.sourceId)} {event.position || ''}{' '}
        {link && event.relatedId && (
          <ItemLink id={WorkItemId.make(event.relatedId)}>{shortId(event.relatedId)}</ItemLink>
        )}
        {event.kind === workEventAssessment && event.relatedId}
      </div>
    </li>
  )
}
