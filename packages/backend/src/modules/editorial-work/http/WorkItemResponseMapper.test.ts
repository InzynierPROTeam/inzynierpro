import { expect, it } from '@effect/vitest'
import { ChamberDataCheck } from '@inzpro/api-contracts/modules/work-items/responses'
import { WorkSourceCount } from '@inzpro/domain/modules/work-items/work-item'
import { DateTime, Option, Schema } from 'effect'

import { idOf, itemIdOf, question } from '../testing/WorkItemSamples.js'
import * as WorkItemResponseMapper from './WorkItemResponseMapper.js'

const at = DateTime.makeUnsafe('2026-11-13T08:00:00.000Z')
const iso = '2026-11-13T08:00:00.000Z'

it('answers an item with nulls for what it does not have', () => {
  const item = {
    id: itemIdOf(1),
    title: Option.none(),
    chamberDataReason: Option.none(),
    description: '',
    kind: 'question_issue' as const,
    status: 'open' as const,
    priority: 'normal' as const,
    assigneeId: Option.none(),
    assigneeName: Option.none(),
    needsReassignment: false,
    submissionCount: WorkSourceCount.make(1),
    createdAt: at,
    updatedAt: at,
    previousId: Option.some(itemIdOf(2)),
    resolvingRevisionId: Option.none(),
    mergedInto: Option.none(),
  }

  expect(WorkItemResponseMapper.toResponse(item)).toEqual({
    ...item,
    title: null,
    chamberDataReason: null,
    assigneeId: null,
    assigneeName: null,
    createdAt: iso,
    updatedAt: iso,
    previousId: itemIdOf(2),
    resolvingRevisionId: null,
    mergedInto: null,
  })
})

it('answers a history entry with the names it has', () => {
  const entry = {
    id: idOf(3),
    kind: 'note' as const,
    actor: Option.some('Redaktor'),
    value: Option.some('Sprawdzić.'),
    sourceId: Option.none(),
    relatedId: Option.none(),
    assignee: Option.none(),
    position: Option.none(),
    reason: Option.some('Duplikat.'),
    createdAt: at,
  }

  expect(WorkItemResponseMapper.toHistoryEntryResponse(entry)).toEqual({
    id: entry.id,
    kind: 'note',
    actor: 'Redaktor',
    value: 'Sprawdzić.',
    sourceId: null,
    relatedId: null,
    assignee: null,
    position: null,
    reason: 'Duplikat.',
    createdAt: iso,
  })
})

it('answers a target without a current version with no revision', () => {
  expect(
    WorkItemResponseMapper.toWorkTargetResponse(
      { ...question, preview: Option.none() },
      new Map<never, string>(),
    ),
  ).toMatchObject({ ...question, revisionId: null, questionText: null })
})

it('answers a chamber data check without a session as the contract has it', () => {
  const response = WorkItemResponseMapper.toChamberDataCheckResponse({
    chamberType: 'district_chamber',
    chamberId: idOf(51),
    reason: 'stale_contacts',
    examSessionId: Option.none(),
  })

  expect(Schema.decodeSync(ChamberDataCheck)(response)).toEqual(response)
})
