import { describe, expect, it } from '@effect/vitest'
import {
  abandonedAttempt,
  finishedAttempt,
  inProgressAttempt,
  pausedAttempt,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'

import * as AttemptFixtures from '../testing/AttemptFixtures.js'
import { statusOf } from './MockExamAttempt.js'

describe('MockExamAttempt', () => {
  it.each([
    { attempt: AttemptFixtures.inProgress, status: inProgressAttempt },
    { attempt: AttemptFixtures.pausedAt(2), status: pausedAttempt },
    { attempt: AttemptFixtures.finished, status: finishedAttempt },
    { attempt: AttemptFixtures.abandoned, status: abandonedAttempt },
  ])('names the status of an attempt $status', ({ attempt, status }) => {
    expect(statusOf(attempt)).toBe(status)
  })
})
