import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  QuestionCount,
  ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import { favoritesStudySession } from '@inzpro/domain/modules/learning/study-session'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { UserLockService } from '~backend/modules/identity/public.js'
import { isAllowedQuestionCount, StaleSessionScope } from '~backend/modules/learning/public.js'
import { PreparationAccessService } from '~backend/modules/preparation/public.js'

import * as SessionSettingsPolicy from '../domain/SessionSettingsPolicy.js'
import { PersonalQuestionReader } from './ports/PersonalQuestionReader.js'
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

export const execute = Effect.fn('StartFavoritesSessionCommand.execute')(function* ({
  userId,
  pathId,
  documentId,
  questionCount,
}: Input) {
  const transaction = yield* Transaction
  const userLockService = yield* UserLockService
  const personalQuestionReader = yield* PersonalQuestionReader
  const preparationAccessService = yield* PreparationAccessService

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* userLockService.lockUser(userId)

      const { goal } = yield* preparationAccessService.require(userId, pathId, {
        part: writtenExamAccess,
      })

      yield* requirePathDocument(pathId, documentId)
      yield* refuseUnfinishedSession(userId, pathId, favoritesStudySession, documentId)

      const settings = SessionSettingsPolicy.favoritesSessionSettings(
        yield* personalQuestionReader.favoriteCount(userId, pathId, documentId),
      )

      if (Option.isNone(settings) || !isAllowedQuestionCount(settings.value, questionCount)) {
        return yield* new StaleSessionScope()
      }

      const questions = yield* personalQuestionReader.favoriteCandidates(
        userId,
        pathId,
        documentId,
        questionCount,
      )

      return yield* createStudySession(
        {
          userId,
          qualificationPathId: pathId,
          kind: favoritesStudySession,
          documentId,
          goalVersion: goal.version,
          questions,
        },
        questionCount,
      )
    }),
  )
})
