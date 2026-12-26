import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import type { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import type { StudySessionKind } from '@inzpro/domain/modules/learning/study-session'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { currentLearningRound, StaleSessionScope } from '~backend/modules/learning/public.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { NewStudySession } from '../domain/session/StudySession.js'
import { StudyCategoryNotFound, UnfinishedSessionExists } from './OralStudyErrors.js'
import { StudyMaterialReader } from './ports/StudyMaterialReader.js'
import { StudySessionReader } from './ports/StudySessionReader.js'
import { StudySessionRepository } from './ports/StudySessionRepository.js'

export const requirePathCategory = Effect.fn('OralStudy.StudySessionStart.requirePathCategory')(
  function* (
    userId: UserId,
    pathId: QualificationPathId,
    categoryId: Option.Option<OralQuestionCategoryId>,
  ) {
    if (Option.isNone(categoryId)) {
      return
    }

    const studyMaterialReader = yield* StudyMaterialReader
    const round = currentLearningRound(yield* studyMaterialReader.learningRound(userId, pathId))

    const category = yield* studyMaterialReader.category(
      userId,
      pathId,
      round,
      categoryId.value,
      Option.none(),
    )

    if (Option.isNone(category)) {
      return yield* new StudyCategoryNotFound()
    }
  },
)

export const refuseUnfinishedSession = Effect.fn(
  'OralStudy.StudySessionStart.refuseUnfinishedSession',
)(function* (
  userId: UserId,
  pathId: QualificationPathId,
  kind: StudySessionKind,
  categoryId: Option.Option<OralQuestionCategoryId>,
) {
  const studySessionRepository = yield* StudySessionRepository

  const unfinished = yield* studySessionRepository.findUnfinished(userId, pathId, kind, categoryId)

  if (Option.isSome(unfinished)) {
    return yield* new UnfinishedSessionExists({
      sessionId: unfinished.value.id,
      currentPosition: unfinished.value.currentPosition,
    })
  }
})

export const createStudySession = Effect.fn('OralStudy.StudySessionStart.createStudySession')(
  function* (session: NewStudySession, questionCount: QuestionCount) {
    const studySessionRepository = yield* StudySessionRepository

    if (session.questions.length !== questionCount) {
      return yield* new StaleSessionScope()
    }

    const sessionId = yield* studySessionRepository.create(session)
    const studySessionReader = yield* StudySessionReader
    const { userId, qualificationPathId: pathId } = session

    return yield* Effect.fromOption(yield* studySessionReader.find({ userId, pathId, sessionId }))
  },
  InfrastructureError.wrap('StudySessionStart'),
)
