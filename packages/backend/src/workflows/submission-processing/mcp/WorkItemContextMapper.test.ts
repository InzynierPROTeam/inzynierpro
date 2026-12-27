import { describe, expect, it } from '@effect/vitest'
import { PageLimit, PageNumber } from '@inzpro/domain/common/pagination'
import { WorkSourceCount } from '@inzpro/domain/modules/work-items/work-item'
import { DateTime, Option } from 'effect'
import { idOf, itemIdOf } from '~backend/modules/editorial-work/testing/WorkItemSamples.js'

import * as WorkItemContextMapper from './WorkItemContextMapper.js'

const createdAt = DateTime.makeUnsafe('2026-05-01T10:00:00.000Z')

const item = {
  id: itemIdOf(1),
  title: Option.some('Błędna odpowiedź'),
  chamberDataReason: Option.none(),
  description: 'Sprawdzić odpowiedź.',
  kind: 'question_issue' as const,
  status: 'open' as const,
  priority: 'normal' as const,
  assigneeId: Option.none(),
  assigneeName: Option.none(),
  needsReassignment: false,
  submissionCount: WorkSourceCount.make(0),
  createdAt,
  updatedAt: createdAt,
  previousId: Option.none(),
  resolvingRevisionId: Option.none(),
  mergedInto: Option.none(),
}

describe('WorkItemContextMapper', () => {
  it('names each question the item concerns by its kind', () => {
    const context = WorkItemContextMapper.toWorkItemContext({
      item,
      questions: [{ type: 'oral_question', targetId: idOf(60) }],
      assessments: [],
      previews: [],
      sources: {
        meta: { total: 0, page: PageNumber.make(1), limit: PageLimit.make(10), offset: 0 },
        data: [],
      },
    })

    expect(context).toMatchObject({
      title: 'Błędna odpowiedź',
      questions: [{ kind: 'oral_question', questionId: idOf(60) }],
      sources: { total: 0, items: [] },
    })
  })
})
