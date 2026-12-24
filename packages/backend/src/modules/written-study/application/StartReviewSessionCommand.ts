import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  QuestionCount,
  ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import { reviewStudySession } from '@inzpro/domain/modules/learning/study-session'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { UserLockService } from '~backend/modules/identity/public.js'
import {
  isAllowedQuestionCount,
  StaleSessionScope,
  studyMomentAt,
} from '~backend/modules/learning/public.js'
import { PreparationAccessService } from '~backend/modules/preparation/public.js'

import * as SessionSettingsPolicy from '../domain/SessionSettingsPolicy.js'
import { ReviewQueueReader } from './ports/ReviewQueueReader.js'
import {
  createStudySession,
  refuseUnfinishedSession,
  requirePathDocument,
} from './StudySessionStart.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly documentId: Option.Option<ReferenceDocumentId>
  readonly questionCount: QuestionCount
}

export const execute = Effect.fn('StartReviewSessionCommand.execute')(function* ({
  userId,
  pathId,
  documentId,
  questionCount,
}: Input) {
  const transaction = yield* Transaction
  const userLockService = yield* UserLockService
  const reviewQueueReader = yield* ReviewQueueReader
  const preparationAccessService = yield* PreparationAccessService

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* userLockService.lockUser(userId)

      const { goal } = yield* preparationAccessService.require(userId, pathId, {
        part: writtenExamAccess,
      })

      yield* requirePathDocument(pathId, documentId)
      yield* refuseUnfinishedSession(userId, pathId, reviewStudySession, documentId)

      const moment = studyMomentAt(yield* DateTime.now)
      const queue = yield* reviewQueueReader.queue(userId, pathId, documentId, moment)
      const settings = SessionSettingsPolicy.reviewSessionSettings(queue.dueCount)

      if (Option.isNone(settings) || !isAllowedQuestionCount(settings.value, questionCount)) {
        return yield* new StaleSessionScope()
      }

      const questions = yield* reviewQueueReader.candidates(
        userId,
        pathId,
        documentId,
        moment,
        questionCount,
      )

      return yield* createStudySession(
        {
          userId,
          qualificationPathId: pathId,
          kind: reviewStudySession,
          documentId,
          goalVersion: goal.version,
          questions,
        },
        questionCount,
      )
    }),
  )
})
