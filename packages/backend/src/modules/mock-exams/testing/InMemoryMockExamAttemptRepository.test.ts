import { layer } from '@effect/vitest'
import type { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { Effect } from 'effect'

import * as InMemoryMockExamAttemptRepository from './InMemoryMockExamAttemptRepository.js'
import { mockExamAttemptRepositoryContract } from './MockExamAttemptRepositoryContract.js'
import * as NewAttemptFixtures from './NewAttemptFixtures.js'

const known = NewAttemptFixtures.newAttempt()

const revisions = new Map<QuestionRevisionId, InMemoryMockExamAttemptRepository.Revision>(
  known.attempt.questions.map((question, index) => [
    question.questionRevisionId,
    known.revisions[index]!,
  ]),
)

layer(InMemoryMockExamAttemptRepository.layer({ duration: known.duration, revisions }))(
  'InMemoryMockExamAttemptRepository',
  it => {
    mockExamAttemptRepositoryContract(it, Effect.succeed(known))
  },
)
