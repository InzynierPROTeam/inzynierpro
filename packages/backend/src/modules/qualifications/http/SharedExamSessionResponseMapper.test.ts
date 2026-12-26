import { describe, expect, it } from '@effect/vitest'
import { ExamSessionOption as ExamSessionOptionResponse } from '@inzpro/api-contracts/modules/exam-calendar/responses'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { DateTime, Schema } from 'effect'

import * as SharedExamSessionResponseMapper from './SharedExamSessionResponseMapper.js'

describe('SharedExamSessionResponseMapper', () => {
  it('sends the written exam date as a UTC timestamp', () => {
    const session = {
      id: ExamSessionId.make('0190a000-0000-7000-8000-000000000001'),
      name: 'Session',
      isConfirmed: false,
    }

    const response = SharedExamSessionResponseMapper.toResponse({
      ...session,
      writtenAt: DateTime.makeUnsafe('2027-05-20T22:00:00.000Z'),
    })

    expect(response).toEqual({ ...session, writtenAt: '2027-05-20T22:00:00.000Z' })
    expect(Schema.is(ExamSessionOptionResponse)(response)).toBe(true)
  })
})
