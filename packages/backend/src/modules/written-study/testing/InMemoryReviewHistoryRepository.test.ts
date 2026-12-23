import { expect, layer } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { studyMode } from '@inzpro/domain/modules/learning/review'
import { StudySessionId } from '@inzpro/domain/modules/learning/study-session'
import { UserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import { Effect, Exit } from 'effect'

import { ReviewHistoryRepository } from '../application/ports/ReviewHistoryRepository.js'
import { type AnswerEvidence, EvidenceSource } from '../domain/AnswerEvidence.js'
import * as ApplicationFixtures from './ApplicationFixtures.js'
import * as InMemoryReviewHistoryRepository from './InMemoryReviewHistoryRepository.js'
import { reviewHistoryRepositoryContract } from './ReviewHistoryRepositoryContract.js'
import * as StudyFixtures from './StudyFixtures.js'

const revisionId = StudyFixtures.revisionIdOf(1)

const learner = {
  userId: ApplicationFixtures.userId,
  qualificationPathId: ApplicationFixtures.pathId,
  goalVersion: UserExamGoalVersion.make(1),
}

const evidence: AnswerEvidence = {
  questionId: StudyFixtures.questionIdOf(1),
  questionRevisionId: revisionId,
  answerId: StudyFixtures.wrongAnswerIdOf(1),
  isCorrect: false,
  mode: studyMode,
  assistance: 'none',
  answeredAt: StudyFixtures.openedAt,
  source: EvidenceSource.StudySessionAnswer({
    sessionId: StudyFixtures.sessionId,
    position: StudyFixtures.sheetQuestion(1).position,
  }),
}

const revisions = new Map([
  [
    revisionId,
    {
      questionRevisionId: revisionId,
      substantiveRevisionId: revisionId,
      currentSubstantiveRevisionId: revisionId,
    },
  ],
])

let answeredSheets = 0

const answeredSheet = Effect.sync(() => {
  answeredSheets += 1

  return {
    learner: { ...learner, userId: UserId.make(StudyFixtures.uuid(700 + answeredSheets)) },
    evidence: {
      ...evidence,
      source: EvidenceSource.StudySessionAnswer({
        sessionId: StudySessionId.make(StudyFixtures.uuid(800 + answeredSheets)),
        position: StudyFixtures.sheetQuestion(1).position,
      }),
    },
  }
})

layer(InMemoryReviewHistoryRepository.layer({ revisions }))(
  'InMemoryReviewHistoryRepository',
  it => {
    reviewHistoryRepositoryContract(it, answeredSheet)

    it.effect('refuses a second event of the same answer', () =>
      Effect.gen(function* () {
        const reviewHistoryRepository = yield* ReviewHistoryRepository
        const sheet = yield* answeredSheet

        yield* reviewHistoryRepository.addEvents(sheet.learner, [sheet.evidence])

        const again = yield* Effect.exit(
          reviewHistoryRepository.addEvents(sheet.learner, [sheet.evidence]),
        )

        expect(Exit.hasDies(again)).toBe(true)
      }),
    )
  },
)
