import type { WorkHistoryEntry } from '@inzpro/api-contracts/modules/work-items/responses'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { joinWithDivider } from '@inzpro/utils/string'
import { m } from '~admin/paraglide/messages.js'
import { formatTime } from '~admin/utils/format-time'

import { label } from '../utils'
import { ItemLink } from './ItemLink'

type HistoryEntryProps = { event: WorkHistoryEntry }

export const HistoryEntry: React.FC<HistoryEntryProps> = ({ event }) => {
  const link = event.relatedId && (event.kind === 'merged' || event.kind === 'moved')

  return (
    <li className="flex min-w-0 flex-col gap-1 py-4 text-sm [overflow-wrap:anywhere]">
      <p className="text-muted-foreground">
        {joinWithDivider([formatTime(event.createdAt), event.actor ?? m['work.deleted']()], ' · ')}
      </p>
      <div>
        <strong>{label(event.kind)}</strong>{' '}
        {event.value && (event.kind === 'note' ? event.value : label(event.value))}{' '}
        {event.kind === 'assignment' && (event.assignee ?? m['work.unassigned']())}{' '}
        {event.sourceId?.slice(-8)} {event.position || ''}{' '}
        {link && event.relatedId && (
          <ItemLink id={WorkItemId.make(event.relatedId)}>{event.relatedId.slice(-8)}</ItemLink>
        )}
        {event.kind === 'assessment' && event.relatedId}
      </div>
    </li>
  )
}
