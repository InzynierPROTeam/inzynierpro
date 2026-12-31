import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  type OralQuestionCategoryId,
  type OralStudyGroup,
  remainingOralQuestions,
} from '@inzpro/domain/modules/learning-content/oral-question-category'
import type { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { regularStudySession } from '@inzpro/domain/modules/learning/study-session'
import type { OralQuestionScope } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { UserLocks } from '~backend/modules/identity/public.js'
import {
  currentLearningRound,
  isAllowedQuestionCount,
  StaleSessionScope,
} from '~backend/modules/learning/public.js'
import { PreparationAccess } from '~backend/modules/preparation/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import * as OralQuestionScopePolicy from '../../domain/OralQuestionScopePolicy.js'
import * as SessionSettingsPolicy from '../../domain/SessionSettingsPolicy.js'
import { StudyCategoryNotFound } from '../OralStudyErrors.js'
import { StudyMaterialReader } from '../ports/StudyMaterialReader.js'
import { createStudySession, refuseUnfinishedSession } from '../StudySessionStart.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly categoryId: OralQuestionCategoryId
  readonly group: Option.Option<OralStudyGroup>
  readonly questionCount: QuestionCount
  readonly questionScope: OralQuestionScope
}

export const execute = Effect.fn('OralStudy.StartStudySessionCommand.execute')(function* ({
  userId,
  pathId,
  categoryId,
  questionCount,
  group,
  questionScope,
}: Input) {
  const transaction = yield* Transaction
  const userLocks = yield* UserLocks
  const studyMaterialReader = yield* StudyMaterialReader
  const preparationAccess = yield* PreparationAccess

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* userLocks.lockUser(userId)

      const { goal, districtChamber } = yield* preparationAccess.require(userId, pathId, {
        part: oralExamAccess,
      })

      const { reportedIn } = yield* OralQuestionScopePolicy.oralQuestionFilter(
        questionScope,
        districtChamber,
      )

      yield* refuseUnfinishedSession(userId, pathId, regularStudySession, Option.some(categoryId))

      const round = currentLearningRound(yield* studyMaterialReader.learningRound(userId, pathId))

      const category = yield* studyMaterialReader.category(
        userId,
        pathId,
        round,
        categoryId,
        reportedIn,
      )

      if (Option.isNone(category)) {
        const onPath =
          Option.isSome(reportedIn) &&
          Option.isSome(
            yield* studyMaterialReader.category(userId, pathId, round, categoryId, Option.none()),
          )

        return yield* onPath ? new StaleSessionScope() : new StudyCategoryNotFound()
      }

      let pool = category.value.availableQuestionCount

      if (Option.isSome(group)) {
        const groups = yield* studyMaterialReader.groups(
          userId,
          pathId,
          round,
          categoryId,
          reportedIn,
        )

        const selected = groups.find(
          child => Option.getOrElse(child.id, () => remainingOralQuestions) === group.value,
        )

        if (!selected) {
          return yield* new StaleSessionScope()
        }

        pool = selected.availableQuestionCount
      }

      if (!isAllowedQuestionCount(SessionSettingsPolicy.oralStudySettings(pool), questionCount)) {
        return yield* new StaleSessionScope()
      }

      const questions = yield* studyMaterialReader.sessionCandidates(
        userId,
        pathId,
        round,
        categoryId,
        questionCount,
        reportedIn,
        group,
      )

      return yield* createStudySession(
        {
          userId,
          qualificationPathId: pathId,
          kind: regularStudySession,
          categoryId: Option.some(categoryId),
          goalVersion: goal.version,
          questions,
        },
        questionCount,
      )
    }),
  )
})
