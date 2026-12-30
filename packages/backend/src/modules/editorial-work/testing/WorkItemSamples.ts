import { Uuid } from '@inzpro/domain/common/id'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Option } from 'effect'

import type { AttachedSource, WorkItem } from '../domain/WorkItem.js'

export const idOf = (suffix: number) =>
  Uuid.make(`0190a000-0000-7000-8000-${String(suffix).padStart(12, '0')}`)

export const itemIdOf = (suffix: number) => WorkItemId.make(idOf(suffix))

export const question = { type: 'written_question', targetId: idOf(50) } as const

export const reportSource: AttachedSource = {
  type: 'question_report',
  id: idOf(10),
  question: Option.some(question),
}

export const appSource: AttachedSource = {
  type: 'app_report',
  id: idOf(11),
  question: Option.none(),
}

export const recallSource: AttachedSource = {
  type: 'recalled_question_set',
  id: idOf(12),
  question: Option.none(),
}

export const itemOf = (changes: Partial<WorkItem> = {}): WorkItem => ({
  id: itemIdOf(1),
  kind: 'question_issue',
  status: 'open',
  priority: 'normal',
  assigneeId: Option.none(),
  targets: [],
  sources: [],
  unattached: [],
  candidates: [],
  hasPublishedFix: false,
  hasPublishedOwnFix: false,
  hasActiveSuccessor: false,
  ...changes,
})

export const recalledMaterial = {
  label: 'Sesja',
  kind: 'oral',
  question: 'Test?',
  note: null,
  generalChamberId: idOf(95),
  districtChamberId: null,
  examSessionId: idOf(96),
  qualificationPathId: idOf(97),
} as const
