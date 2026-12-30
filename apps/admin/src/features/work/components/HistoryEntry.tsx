import type { WorkHistoryEntry } from '@inzpro/api-contracts/modules/work-items/responses'
import { contentEditPermission, hasPermission } from '@inzpro/domain/common/permission'
import { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import {
  oralQuestionRevision,
  writtenQuestionRevision,
} from '@inzpro/domain/modules/learning-content/question-content-revision'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import {
  WorkItemId,
  assessmentCandidate,
  workEventFix,
  workEventDeveloped,
  workEventAssessment,
  workEventAssignment,
  workEventMerged,
  workEventMoved,
  workEventNote,
  workEventAttached,
  workSourceEliBuild,
} from '@inzpro/domain/modules/work-items/work-item'
import { joinWithDivider } from '@inzpro/utils/string'
import { Link } from '@tanstack/react-router'
import { staffRouteApi } from '~admin/features/staff/utils'
import { m } from '~admin/paraglide/messages.js'
import { formatTime } from '~admin/utils/format-time'

import { label, shortId } from '../utils'
import { ItemLink } from './ItemLink'

type HistoryEntryProps = { event: WorkHistoryEntry }

export const HistoryEntry: React.FC<HistoryEntryProps> = ({ event }) => {
  const { session } = staffRouteApi.useRouteContext()

  const actor =
    event.kind === workEventAttached && event.value === workSourceEliBuild
      ? m['work.system']()
      : (event.actor ?? m['work.deleted']())

  const link = event.relatedId && (event.kind === workEventMerged || event.kind === workEventMoved)

  return (
    <li className="flex min-w-0 flex-col gap-1 py-4 text-sm [overflow-wrap:anywhere]">
      <p className="text-muted-foreground">
        {joinWithDivider([formatTime(event.createdAt), actor], ' · ')}
      </p>
      <div>
        <strong>{label(event.kind)}</strong>{' '}
        {event.value && (event.kind === workEventNote ? event.value : label(event.value))}{' '}
        {event.kind === workEventAssignment && (event.assignee ?? m['work.unassigned']())}{' '}
        {event.sourceId && shortId(event.sourceId)} {event.position || ''}{' '}
        {link && event.relatedId && (
          <ItemLink id={WorkItemId.make(event.relatedId)}>{shortId(event.relatedId)}</ItemLink>
        )}
        {event.kind === workEventDeveloped &&
          event.relatedId &&
          event.value === writtenQuestionRevision && (
            <Link
              className="underline underline-offset-4"
              to="/content/written-questions/$questionId"
              params={{ questionId: WrittenQuestionId.make(event.relatedId) }}
            >
              {shortId(event.relatedId)}
            </Link>
          )}
        {event.kind === workEventDeveloped &&
          event.relatedId &&
          event.value === oralQuestionRevision && (
            <Link
              className="underline underline-offset-4"
              to="/content/oral-questions/$questionId"
              params={{ questionId: OralQuestionId.make(event.relatedId) }}
            >
              {shortId(event.relatedId)}
            </Link>
          )}
        {event.kind === workEventAssessment &&
          event.value === assessmentCandidate &&
          event.relatedId &&
          hasPermission(session, contentEditPermission) && (
            <Link
              className="underline underline-offset-4"
              to="/candidates/$id"
              params={{ id: event.relatedId }}
            >
              {m['candidates.question']()}
            </Link>
          )}
        {((event.kind === workEventAssessment && event.value !== assessmentCandidate) ||
          event.kind === workEventFix) &&
          event.relatedId}
      </div>
      {event.reason && <p className="whitespace-pre-wrap">{event.reason}</p>}
    </li>
  )
}
