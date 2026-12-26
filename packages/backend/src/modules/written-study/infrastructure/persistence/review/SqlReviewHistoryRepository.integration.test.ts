import { expect } from '@effect/vitest'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  cosmeticChange,
  substantiveChange,
} from '@inzpro/domain/modules/learning-content/question-revision'
import {
  QuestionCount,
  type ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import { studyMode } from '@inzpro/domain/modules/learning/review'
import {
  regularStudySession,
  SessionQuestionPosition,
} from '@inzpro/domain/modules/learning/study-session'
import { UserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { LearningRoundNumber } from '~backend/modules/learning/public.js'
import { publishExamRevision, examRuntime } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import { ReviewHistoryRepository } from '../../../application/ports/ReviewHistoryRepository.js'
import { StudyMaterialReader } from '../../../application/ports/StudyMaterialReader.js'
import { StudySessionRepository } from '../../../application/ports/StudySessionRepository.js'
import { type AnswerEvidence, EvidenceSource } from '../../../domain/AnswerEvidence.js'
import { SessionEvent } from '../../../domain/session/WrittenStudySessionEvent.js'
import * as WrittenReviewPolicy from '../../../domain/WrittenReviewPolicy.js'
import { reviewHistoryRepositoryContract } from '../../../testing/ReviewHistoryRepositoryContract.js'
import { daysIn, studyNeighbours } from '../../../testing/StudyLearner.js'

integration('SqlReviewHistoryRepository', shared => {
  shared.layer(examRuntime)(it => {
    const answerOn = Effect.fnUntraced(function* (
      userId: UserId,
      pathId: QualificationPathId,
      documentId: ReferenceDocumentId,
    ) {
      const reviewHistoryRepository = yield* ReviewHistoryRepository
      const studyMaterialReader = yield* StudyMaterialReader
      const studySessionRepository = yield* StudySessionRepository

      const questions = yield* studyMaterialReader.sessionCandidates(
        userId,
        pathId,
        LearningRoundNumber.make(1),
        documentId,
        'uncovered',
        QuestionCount.make(1),
      )

      const sessionId = yield* studySessionRepository.create({
        userId,
        qualificationPathId: pathId,
        kind: regularStudySession,
        documentId: Option.some(documentId),
        goalVersion: UserExamGoalVersion.make(1),
        questions,
      })

      const [drawn] = questions
      const position = SessionQuestionPosition.make(1)
      const answerId = drawn!.answerIds[0]!

      yield* studySessionRepository.save(sessionId, [
        SessionEvent.QuestionAnswered({
          position,
          questionId: drawn!.questionId,
          questionRevisionId: drawn!.questionRevisionId,
          answer: { answerId, isCorrect: false, isAssisted: false },
          assistance: WrittenReviewPolicy.noAssistance,
          continueAt: position,
          answeredAt: daysIn(0),
        }),
      ])

      const evidence: AnswerEvidence = {
        questionId: drawn!.questionId,
        questionRevisionId: drawn!.questionRevisionId,
        answerId,
        isCorrect: false,
        mode: studyMode,
        assistance: WrittenReviewPolicy.noAssistance,
        answeredAt: daysIn(0),
        source: EvidenceSource.StudySessionAnswer({ sessionId, position }),
      }

      return {
        learner: {
          userId,
          qualificationPathId: pathId,
          goalVersion: UserExamGoalVersion.make(1),
        },
        reviewHistoryRepository,
        evidence,
      }
    })

    const answeredSheet = Effect.gen(function* () {
      const neighbours = yield* studyNeighbours(1)
      const { userId, pathId, documentId } = neighbours.mine

      return { ...(yield* answerOn(userId, pathId, documentId)), neighbours }
    })

    const neighboursOf = Effect.fnUntraced(function* ({
      neighbours: { myOtherPath, stranger },
    }: Effect.Success<typeof answeredSheet>) {
      return {
        sameLearnerElsewhere: yield* answerOn(
          myOtherPath.userId,
          myOtherPath.pathId,
          myOtherPath.documentId,
        ),
        otherLearnerHere: yield* answerOn(stranger.userId, stranger.pathId, stranger.documentId),
      }
    })

    reviewHistoryRepositoryContract(it, answeredSheet, neighboursOf, ({ evidence }) =>
      Effect.asVoid(publishExamRevision(evidence.questionId, substantiveChange)),
    )

    it.effect('keeps the card through a cosmetic change of the question', () =>
      Effect.gen(function* () {
        const { reviewHistoryRepository, learner, evidence } = yield* answeredSheet
        const { userId, qualificationPathId } = learner
        const { questionId, questionRevisionId } = evidence
        yield* reviewHistoryRepository.addEvents(
          learner,
          [evidence],
          WrittenReviewPolicy.writtenReviewRulesVersion,
        )

        yield* reviewHistoryRepository.storeStates([
          {
            userId,
            qualificationPathId,
            questionId,
            substantiveRevisionId: questionRevisionId,
            rulesVersion: WrittenReviewPolicy.writtenReviewRulesVersion,
            card: {
              dueAt: daysIn(1),
              lastReviewAt: Option.some(daysIn(0)),
              stability: 1,
              stabilityFast: 1,
              difficulty: 5,
              state: 1,
              scheduleStatus: 'learning',
              reps: 1,
              lapses: 0,
              scheduledDays: 1,
              learningStep: 0,
            },
          },
        ])
        yield* publishExamRevision(questionId, cosmeticChange)

        expect(
          yield* reviewHistoryRepository.cards(userId, qualificationPathId, [questionId]),
        ).toHaveProperty('size', 1)
      }),
    )

    it.effect('tells an answered wording from the one asked now', () =>
      Effect.gen(function* () {
        const { reviewHistoryRepository, evidence } = yield* answeredSheet
        const { questionId, questionRevisionId } = evidence
        const revision = yield* publishExamRevision(questionId, substantiveChange)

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
