import { expect, layer } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { studyMode } from '@inzpro/domain/modules/learning/review'
import { StudySessionId } from '@inzpro/domain/modules/learning/study-session'
import { UserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Exit } from 'effect'

import {
  ReviewHistoryRepository,
  type RevisionContent,
} from '../application/ports/ReviewHistoryRepository.js'
import { type AnswerEvidence, EvidenceSource } from '../domain/AnswerEvidence.js'
import * as ApplicationFixtures from './ApplicationFixtures.js'
import * as InMemoryReviewHistoryRepository from './InMemoryReviewHistoryRepository.js'
import { reviewHistoryRepositoryContract } from './ReviewHistoryRepositoryContract.js'
import * as StudyFixtures from './StudyFixtures.js'

const learner = {
  userId: ApplicationFixtures.userId,
  qualificationPathId: ApplicationFixtures.pathId,
  goalVersion: UserExamGoalVersion.make(1),
}

const evidence: AnswerEvidence = {
  questionId: StudyFixtures.questionIdOf(1),
  questionRevisionId: StudyFixtures.revisionIdOf(1),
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

const revisions = new Map<QuestionRevisionId, RevisionContent>()

let drawn = 0

const drawnUuid = () => {
  drawn += 1

  return StudyFixtures.uuid(700 + drawn)
}

const contentOf = (
  questionRevisionId: QuestionRevisionId,
  currentSubstantiveRevisionId = questionRevisionId,
) => ({
  questionRevisionId,
  substantiveRevisionId: questionRevisionId,
  currentSubstantiveRevisionId,
})

const publishedRevision = () => {
  const id = QuestionRevisionId.make(drawnUuid())

  revisions.set(id, contentOf(id))

  return id
}

const sheetOf = (owner: typeof learner) => ({
  learner: owner,
  evidence: {
    ...evidence,
    questionRevisionId: publishedRevision(),
    source: EvidenceSource.StudySessionAnswer({
      sessionId: StudySessionId.make(drawnUuid()),
      position: StudyFixtures.sheetQuestion(1).position,
    }),
  },
})

const answeredSheet = Effect.sync(() => sheetOf({ ...learner, userId: UserId.make(drawnUuid()) }))

const neighboursOf = (sheet: ReturnType<typeof sheetOf>['learner']) =>
  Effect.sync(() => ({
    sameLearnerElsewhere: sheetOf({
      ...sheet,
      qualificationPathId: QualificationPathId.make(drawnUuid()),
    }),
    otherLearnerHere: sheetOf({ ...sheet, userId: UserId.make(drawnUuid()) }),
  }))

layer(InMemoryReviewHistoryRepository.layer({ revisions }))(
  'InMemoryReviewHistoryRepository',
  it => {
    reviewHistoryRepositoryContract(
      it,
      answeredSheet,
      ({ learner }) => neighboursOf(learner),
      ({ evidence: { questionRevisionId } }) =>
        Effect.sync(() => {
          revisions.set(
            questionRevisionId,
            contentOf(questionRevisionId, QuestionRevisionId.make(drawnUuid())),
          )
        }),
    )

    it.effect('refuses a second event of the same answer', () =>
      Effect.gen(function* () {
        const reviewHistoryRepository = yield* ReviewHistoryRepository
        const sheet = yield* answeredSheet

        yield* reviewHistoryRepository.addEvents(sheet.learner, [sheet.evidence], 'written-1')

        const again = yield* Effect.exit(
          reviewHistoryRepository.addEvents(sheet.learner, [sheet.evidence], 'written-1'),
        )

        expect(Exit.hasDies(again)).toBe(true)
      }),
    )
  },
)
