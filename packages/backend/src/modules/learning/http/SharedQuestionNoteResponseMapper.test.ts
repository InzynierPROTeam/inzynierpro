import { describe, expect, it } from '@effect/vitest'
import { QuestionNote as QuestionNoteResponse } from '@inzpro/api-contracts/modules/learning/responses'
import { QuestionNoteText } from '@inzpro/domain/modules/learning/question-note'
import { DateTime, Schema } from 'effect'

import * as SharedQuestionNoteResponseMapper from './SharedQuestionNoteResponseMapper.js'

describe('SharedQuestionNoteResponseMapper', () => {
  it('answers the note with the time of its last edit', () => {
    const response = SharedQuestionNoteResponseMapper.toResponse({
      text: QuestionNoteText.make('Check the span.'),
      updatedAt: DateTime.makeUnsafe('2027-01-14T12:00:00.000Z'),
      refersToEarlierWording: true,
    })

    expect(response).toEqual({
      text: 'Check the span.',
      updatedAt: '2027-01-14T12:00:00.000Z',
      refersToEarlierWording: true,
    })
    expect(Schema.is(QuestionNoteResponse)(response)).toBe(true)
  })
})
