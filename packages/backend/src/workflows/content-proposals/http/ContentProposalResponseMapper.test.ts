import { describe, expect, it } from '@effect/vitest'
import { Uuid } from '@inzpro/domain/common/id'
import { GuidelinesVersionNumber } from '@inzpro/domain/modules/guidelines/guidelines'
import {
  type QuestionContentRevisionKind,
  writtenQuestionRevision,
} from '@inzpro/domain/modules/learning-content/question-content-revision'
import { DateTime, Option } from 'effect'

import * as world from '../testing/ProposalWorld.js'
import * as ContentProposalResponseMapper from './ContentProposalResponseMapper.js'

const kind: QuestionContentRevisionKind = writtenQuestionRevision

const proposal = {
  kind,
  revisionId: Uuid.make('40000000-0000-7000-8000-000000000104'),
  authorName: Option.some('Redaktor'),
  createdAt: DateTime.makeUnsafe('2026-10-01T10:00:00Z'),
  guidelinesVersions: [
    { kind: 'general', version: GuidelinesVersionNumber.make(1) },
    { kind: 'written_question', version: GuidelinesVersionNumber.make(2) },
  ] as const,
  itemId: world.workItemId,
  basis: Option.none(),
  flagged: true,
  clearedAt: Option.none(),
  clearedByName: Option.none(),
  candidateIds: [],
  sources: [],
  basisChange: Option.none(),
}

describe('ContentProposalResponseMapper', () => {
  it('says a flagged draft awaits a check until someone clears it', () => {
    const cleared = ContentProposalResponseMapper.toResponse({
      ...proposal,
      clearedAt: Option.some(DateTime.makeUnsafe('2026-10-02T10:00:00Z')),
    })

    expect(ContentProposalResponseMapper.toResponse(proposal)).toMatchObject({
      awaitsCompatibilityCheck: true,
      workItemId: world.workItemId,
      clearedAt: null,
      questionChange: null,
    })
    expect(cleared.awaitsCompatibilityCheck).toBe(false)
  })
})
