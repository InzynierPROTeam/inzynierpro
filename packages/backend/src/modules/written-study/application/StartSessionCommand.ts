import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  QuestionCount,
  ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import {
  regularStudySession,
  type SessionQuestionSelection,
} from '@inzpro/domain/modules/learning/study-session'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { UserLockService } from '~backend/modules/identity/application/UserLockService.js'
import { StaleSessionScope } from '~backend/modules/learning/domain/Errors.js'
import { currentLearningRound } from '~backend/modules/learning/domain/LearningRoundRules.js'
import { isAllowedQuestionCount } from '~backend/modules/learning/domain/SessionCountRules.js'
import { requirePathAccess } from '~backend/modules/preparation/application/PathAccessPolicy.js'
import { StudyReader } from '~backend/modules/written-study/application/StudyReader.js'
import { StudyRepository } from '~backend/modules/written-study/application/StudyRepository.js'
import {
  StudyDocumentNotFound,
  UnfinishedSessionExists,
} from '~backend/modules/written-study/domain/Errors.js'
import {
  sessionQuestionPool,
  writtenStudySettings,
} from '~backend/modules/written-study/domain/SessionPreviewRules.js'
import { shuffleAnswerOrders } from '~backend/modules/written-study/domain/StudySessionRules.js'

export const startSession = Effect.fn('Study.startSession')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  documentId: ReferenceDocumentId,
  questionCount: QuestionCount,
  questionSelection: SessionQuestionSelection,
) {
  const studyReader = yield* StudyReader
  const studyRepository = yield* StudyRepository
  const transaction = yield* Transaction
  const userLockService = yield* UserLockService

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* userLockService.lockUser(userId)
      const assignment = yield* requirePathAccess(userId, pathId, { part: writtenExamAccess })

      const unfinished = yield* studyReader.unfinishedSession(
        userId,
        pathId,
        regularStudySession,
        Option.some(documentId),
      )

      if (Option.isSome(unfinished)) {
        return yield* new UnfinishedSessionExists({
          sessionId: unfinished.value.id,
          currentPosition: unfinished.value.currentPosition,
        })
      }

      const round = currentLearningRound(yield* studyReader.learningRound(userId, pathId))
      const document = yield* studyReader.document(userId, pathId, round, documentId)

      if (Option.isNone(document)) {
        return yield* new StudyDocumentNotFound()
      }

      const pool = sessionQuestionPool(document.value)

      if (
        pool.selection !== questionSelection ||
        !isAllowedQuestionCount(writtenStudySettings(pool.questionCount), questionCount)
      ) {
        return yield* new StaleSessionScope()
      }

      const candidates = yield* studyReader.sessionCandidates(
        userId,
        pathId,
        round,
        documentId,
        questionSelection,
        questionCount,
      )

      if (candidates.length !== questionCount) {
        return yield* new StaleSessionScope()
      }

      const questions = yield* shuffleAnswerOrders(candidates)

      return yield* studyRepository.createSession({
        userId,
        qualificationPathId: pathId,
        kind: regularStudySession,
        documentId: Option.some(documentId),
        goalVersion: assignment.goal.version,
        questions,
      })
    }),
  )
})
