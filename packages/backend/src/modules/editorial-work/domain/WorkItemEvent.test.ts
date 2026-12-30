import {
  assessmentCandidate,
  assessmentDuplicate,
  assessmentUnusable,
} from '@inzpro/domain/modules/work-items/work-item'
import { Option } from 'effect'
import { expect, it } from 'vitest'

import { candidateChangeFor } from './WorkItemEvent.js'

it('creates recalled candidates and limits reassessment to new ones', () => {
  expect(candidateChangeFor(assessmentCandidate)).toEqual({
    origin: 'recalled',
    status: 'new',
    reason: Option.none(),
    note: Option.none(),
  })

  for (const assessment of [assessmentDuplicate, assessmentUnusable] as const) {
    expect(candidateChangeFor(assessment)).toMatchObject({
      from: 'new',
      status: 'rejected',
      reason: Option.some('not_a_question'),
    })
  }
})
