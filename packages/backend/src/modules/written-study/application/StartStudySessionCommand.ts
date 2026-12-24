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
import { UserLockService } from '~backend/modules/identity/public.js'
import {
  currentLearningRound,
  isAllowedQuestionCount,
  StaleSessionScope,
} from '~backend/modules/learning/public.js'
import { PreparationAccessService } from '~backend/modules/preparation/public.js'

import * as SessionSettingsPolicy from '../domain/SessionSettingsPolicy.js'
import { StudyMaterialReader } from './ports/StudyMaterialReader.js'
import { createStudySession, refuseUnfinishedSession } from './StudySessionStart.js'
import { StudyDocumentNotFound } from './WrittenStudyErrors.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly documentId: ReferenceDocumentId
  readonly questionCount: QuestionCount
  readonly questionSelection: SessionQuestionSelection
}

export const execute = Effect.fn('StartStudySessionCommand.execute')(function* ({
  userId,
  pathId,
  documentId,
  questionCount,
  questionSelection,
}: Input) {
  const transaction = yield* Transaction
  const userLockService = yield* UserLockService
  const studyMaterialReader = yield* StudyMaterialReader
  const preparationAccessService = yield* PreparationAccessService

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* userLockService.lockUser(userId)

      const { goal } = yield* preparationAccessService.require(userId, pathId, {
        part: writtenExamAccess,
      })

      yield* refuseUnfinishedSession(userId, pathId, regularStudySession, Option.some(documentId))

      const round = currentLearningRound(yield* studyMaterialReader.learningRound(userId, pathId))
      const document = yield* studyMaterialReader.document(userId, pathId, round, documentId)

      if (Option.isNone(document)) {
        return yield* new StudyDocumentNotFound()
      }

      const pool = SessionSettingsPolicy.sessionQuestionPool(document.value)

      if (
        pool.selection !== questionSelection ||
        !isAllowedQuestionCount(
          SessionSettingsPolicy.writtenStudySettings(pool.questionCount),
          questionCount,
        )
      ) {
        return yield* new StaleSessionScope()
      }

      const questions = yield* studyMaterialReader.sessionCandidates(
        userId,
        pathId,
        round,
        documentId,
        questionSelection,
        questionCount,
      )

      return yield* createStudySession(
        {
          userId,
          qualificationPathId: pathId,
          kind: regularStudySession,
          documentId: Option.some(documentId),
          goalVersion: goal.version,
          questions,
        },
        questionCount,
      )
    }),
  )
})
