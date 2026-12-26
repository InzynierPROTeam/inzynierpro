import { describe, expect, it } from '@effect/vitest'
import { DateTime, Option } from 'effect'
import { idOf } from '~backend/modules/editorial-work/testing/WorkItemSamples.js'
import { createdAt } from '~backend/modules/submissions/testing/SubmissionSamples.js'

import * as WorkSourceResponseMapper from './WorkSourceResponseMapper.js'

const source = {
  id: idOf(12),
  type: 'recalled_question_set' as const,
  path: Option.none(),
  attached: true,
  category: Option.none(),
  comment: Option.none(),
  text: Option.none(),
  pageUrl: Option.none(),
  location: Option.none(),
  locationId: Option.none(),
  revisionId: Option.none(),
  examPart: Option.some('oral' as const),
  examDate: Option.some(createdAt),
  clientVersion: Option.none(),
  examSession: Option.none(),
  chamber: Option.none(),
  editorReply: Option.none(),
  preview: Option.none(),
  recalls: [],
}

describe('WorkSourceResponseMapper', () => {
  it('writes what a source does not have as null', () => {
    expect(WorkSourceResponseMapper.toWorkSourceResponse(source, new Map())).toMatchObject({
      comment: null,
      revisionId: null,
      questionId: null,
      current: null,
      examPart: 'oral',
      examDate: DateTime.formatIso(createdAt),
    })
  })

  it('writes when a redaction stops being restorable', () => {
    const redaction = {
      id: idOf(70),
      sourceId: source.id,
      position: 1,
      field: 'text' as const,
      expiresAt: createdAt,
    }

    expect(WorkSourceResponseMapper.toWorkRedactionResponse(redaction)).toEqual({
      ...redaction,
      expiresAt: DateTime.formatIso(createdAt),
    })
  })
})
