import type { Uuid } from '@inzpro/domain/common/id'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  type WorkEvent,
  type WorkItemId,
  type WorkSourceType,
  workEventAssessment,
  workEventAssignment,
  workEventAttached,
  workEventDetached,
  workEventDeveloped,
  workEventFix,
  workEventMerged,
  workEventMoved,
  workEventNote,
  workEventPriority,
  workEventRedaction,
  workEventRestored,
  workEventStatus,
} from '@inzpro/domain/modules/work-items/work-item'
import { Option } from 'effect'

import { WorkItemEvent } from './WorkItemEvent.js'

export type HistoryEntry = {
  readonly itemId: WorkItemId
  readonly kind: WorkEvent
  readonly value: Option.Option<string>
  readonly reason: Option.Option<string>
  readonly sourceId: Option.Option<Uuid>
  readonly relatedId: Option.Option<Uuid>
  readonly position: Option.Option<number>
  readonly assigneeId: Option.Option<UserId>
}

const entry = (
  itemId: WorkItemId,
  kind: WorkEvent,
  fields: {
    readonly value?: string
    readonly sourceId?: Uuid
    readonly relatedId?: Uuid
    readonly position?: number
    readonly assigneeId?: Option.Option<UserId>
    readonly reason?: Option.Option<string>
  } = {},
): HistoryEntry => ({
  itemId,
  kind,
  value: Option.fromUndefinedOr(fields.value),
  sourceId: Option.fromUndefinedOr(fields.sourceId),
  relatedId: Option.fromUndefinedOr(fields.relatedId),
  position: Option.fromUndefinedOr(fields.position),
  assigneeId: fields.assigneeId ?? Option.none(),
  reason: fields.reason ?? Option.none(),
})

export const historyOfBuild = (itemId: WorkItemId, type: WorkSourceType, buildId: Uuid) =>
  entry(itemId, workEventAttached, { value: type, sourceId: buildId })

const redactionEntry = (
  kind: WorkEvent,
  {
    itemId,
    sourceId,
    position,
    field,
    redactionId,
  }: Extract<WorkItemEvent, { readonly _tag: 'TextRedacted' | 'TextRestored' }>,
) => entry(itemId, kind, { sourceId, position, value: field, relatedId: redactionId })

export const historyOf = WorkItemEvent.$match({
  Assigned: ({ itemId, assigneeId }) => [entry(itemId, workEventAssignment, { assigneeId })],
  Prioritized: ({ itemId, priority }) => [entry(itemId, workEventPriority, { value: priority })],
  NoteAdded: ({ itemId, note }) => [entry(itemId, workEventNote, { value: note })],
  StatusChanged: ({ itemId, status, reason }) => [
    entry(itemId, workEventStatus, { value: status, reason }),
  ],
  SourceAttached: ({ itemId, source }) => [
    entry(itemId, workEventAttached, { value: source.type, sourceId: source.id }),
  ],
  SourceDetached: ({ itemId, sourceId }) => [entry(itemId, workEventDetached, { sourceId })],
  SourceMoved: ({ itemId, toItemId, source }) => [
    entry(itemId, workEventMoved, { sourceId: source.id, relatedId: toItemId, value: 'out' }),
    entry(toItemId, workEventMoved, { sourceId: source.id, relatedId: itemId, value: 'in' }),
  ],
  Merged: ({ itemId, toItemId }) => [
    entry(itemId, workEventMerged, { relatedId: toItemId, value: 'out' }),
    entry(toItemId, workEventMerged, { relatedId: itemId, value: 'in' }),
  ],
  TargetAdded: () => [],
  RecallAssessed: ({ itemId, sourceId, position, assessment, questionId }) => [
    {
      ...entry(itemId, workEventAssessment, { sourceId, position, value: assessment }),
      relatedId: questionId,
    },
  ],
  TextRedacted: event => [redactionEntry(workEventRedaction, event)],
  TextRestored: event => [redactionEntry(workEventRestored, event)],
  FixLinked: ({ itemId, type, revisionId }) => [
    entry(itemId, workEventFix, { value: type, relatedId: revisionId }),
  ],
  FixPublished: () => [],
  QuestionDeveloped: ({ itemId, sourceId, position, type, questionId }) => [
    entry(itemId, workEventDeveloped, {
      sourceId,
      position,
      value: type,
      relatedId: questionId,
    }),
  ],
})
