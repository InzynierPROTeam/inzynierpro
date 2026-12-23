import { expect } from '@effect/vitest'
import { studyMode } from '@inzpro/domain/modules/learning/review'
import { UserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import { Effect } from 'effect'
import { publishExamRevision, examRuntime } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import { ReviewHistoryRepository } from '../../application/ports/ReviewHistoryRepository.js'
import { StudySessionRepository } from '../../application/ports/StudySessionRepository.js'
import { type AnswerEvidence, EvidenceSource } from '../../domain/AnswerEvidence.js'
import * as WrittenReviewPolicy from '../../domain/WrittenReviewPolicy.js'
import { SessionEvent } from '../../domain/WrittenStudySessionEvent.js'
import { reviewHistoryRepositoryContract } from '../../testing/ReviewHistoryRepositoryContract.js'
import { daysIn, studyLearner } from '../../testing/StudyLearner.js'

integration('SqlReviewHistoryRepository', shared => {
  shared.layer(examRuntime)(it => {
    const answeredSheet = Effect.gen(function* () {
      const { learner, documentId, pathId } = yield* studyLearner(1)
      const reviewHistoryRepository = yield* ReviewHistoryRepository
      const session = yield* learner.start(documentId)
      const found = (yield* learner.question(session.id, 1))!

      const answerId = found.answers[0]!.id

      yield* StudySessionRepository.use(sessions =>
        sessions.save(session.id, [
          SessionEvent.QuestionAnswered({
            position: found.position,
            questionId: found.questionId,
            questionRevisionId: found.questionRevisionId,
            answer: { answerId, isCorrect: false, isAssisted: false },
            assistance: WrittenReviewPolicy.noAssistance,
            continueAt: found.position,
            answeredAt: daysIn(0),
          }),
        ]),
      )

      const evidence: AnswerEvidence = {
        questionId: found.questionId,
        questionRevisionId: found.questionRevisionId,
        answerId,
        isCorrect: false,
        mode: studyMode,
        assistance: WrittenReviewPolicy.noAssistance,
        answeredAt: daysIn(0),
        source: EvidenceSource.StudySessionAnswer({
          sessionId: session.id,
          position: found.position,
        }),
      }

      return {
        learner: {
          userId: learner.userId,
          qualificationPathId: pathId,
          goalVersion: UserExamGoalVersion.make(1),
        },
        reviewHistoryRepository,
        evidence,
      }
    })

    reviewHistoryRepositoryContract(it, answeredSheet)

    it.effect('tells an answered wording from the one asked now', () =>
      Effect.gen(function* () {
        const { reviewHistoryRepository, evidence } = yield* answeredSheet
        const { questionId, questionRevisionId } = evidence
        const revision = yield* publishExamRevision(questionId, 'substantive')

        expect(yield* reviewHistoryRepository.contents([questionRevisionId])).toEqual([
          {
            questionRevisionId,
            substantiveRevisionId: questionRevisionId,
            currentSubstantiveRevisionId: revision.revisionId,
          },
        ])
      }),
    )
  })
})
