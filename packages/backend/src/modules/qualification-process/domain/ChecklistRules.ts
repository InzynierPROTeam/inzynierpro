import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { Option } from 'effect'
import type { ChecklistItem } from '~backend/modules/qualifications/public.js'

import {
  type ChecklistEntry,
  type ChecklistHeader,
  ChecklistSequence,
  type ChecklistTick,
} from './ChecklistModel.js'

export const currentChecklist = (
  latest: Option.Option<ChecklistHeader>,
  examSessionId: ExamSessionId,
) => Option.filter(latest, checklist => checklist.examSessionId === examSessionId)

export const nextChecklistSequence = (latest: Option.Option<ChecklistHeader>) =>
  ChecklistSequence.make(
    Option.match(latest, { onNone: () => 1, onSome: checklist => checklist.sequence + 1 }),
  )

export const carriedOverTicks = (
  items: ReadonlyArray<ChecklistItem>,
  previousTicks: ReadonlyArray<ChecklistTick>,
): ReadonlyArray<Pick<ChecklistTick, 'itemId' | 'tickedAt'>> => {
  const carryingOver = new Set(items.flatMap(item => (item.carriesOver ? [item.id] : [])))

  return previousTicks.flatMap(({ itemId, tickedAt }) =>
    carryingOver.has(itemId) ? [{ itemId, tickedAt }] : [],
  )
}

export const checklistEntries = (
  items: ReadonlyArray<ChecklistItem>,
  ticks: ReadonlyArray<ChecklistTick>,
): ReadonlyArray<ChecklistEntry> => {
  const tickedAt = new Map(ticks.map(tick => [tick.itemId, tick.tickedAt]))

  return items.map(item => ({ ...item, tickedAt: Option.fromNullishOr(tickedAt.get(item.id)) }))
}
