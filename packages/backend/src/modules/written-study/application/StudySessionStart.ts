import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  QuestionCount,
  ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import type { StudySessionKind } from '@inzpro/domain/modules/learning/study-session'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option, Random } from 'effect'
import { StaleSessionScope } from '~backend/modules/learning/public.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { NewStudySession } from '../domain/session/StudySession.js'
import { StudyMaterialReader } from './ports/StudyMaterialReader.js'
import { StudySessionReader } from './ports/StudySessionReader.js'
import { StudySessionRepository } from './ports/StudySessionRepository.js'
import { StudyDocumentNotFound, UnfinishedSessionExists } from './WrittenStudyErrors.js'

export const requirePathDocument = Effect.fn('WrittenStudy.StudySessionStart.requirePathDocument')(
  function* (
    userId: UserId,
    pathId: QualificationPathId,
    documentId: Option.Option<ReferenceDocumentId>,
  ) {
    const studyMaterialReader = yield* StudyMaterialReader

    if (
      Option.isSome(documentId) &&
      Option.isNone(yield* studyMaterialReader.pathDocument(userId, pathId, documentId.value))
    ) {
      return yield* new StudyDocumentNotFound()
    }
  },
)

export const refuseUnfinishedSession = Effect.fn(
  'WrittenStudy.StudySessionStart.refuseUnfinishedSession',
)(function* (
  userId: UserId,
  pathId: QualificationPathId,
  kind: StudySessionKind,
  documentId: Option.Option<ReferenceDocumentId>,
) {
  const studySessionRepository = yield* StudySessionRepository

  const unfinished = yield* studySessionRepository.findUnfinished(userId, pathId, kind, documentId)

  if (Option.isSome(unfinished)) {
    return yield* new UnfinishedSessionExists({
      sessionId: unfinished.value.id,
      currentPosition: unfinished.value.currentPosition,
    })
  }
})

export const createStudySession = Effect.fn('WrittenStudy.StudySessionStart.createStudySession')(
  function* (session: NewStudySession, questionCount: QuestionCount) {
    const studySessionRepository = yield* StudySessionRepository

    if (session.questions.length !== questionCount) {
      return yield* new StaleSessionScope()
    }

    const questions = yield* Effect.forEach(session.questions, candidate =>
      Effect.map(Random.shuffle(candidate.answerIds), answerIds => ({ ...candidate, answerIds })),
    )

    const sessionId = yield* studySessionRepository.create({ ...session, questions })
    const studySessionReader = yield* StudySessionReader
    const { userId, qualificationPathId: pathId } = session

    return yield* Effect.fromOption(yield* studySessionReader.find({ userId, pathId, sessionId }))
  },
  InfrastructureError.wrap('StudySessionStart'),
)
