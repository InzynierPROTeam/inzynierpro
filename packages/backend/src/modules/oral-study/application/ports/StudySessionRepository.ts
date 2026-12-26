import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import type {
  StudySessionKind,
  SessionQuestionPosition,
} from '@inzpro/domain/modules/learning/study-session'
import type { OralStudySessionId } from '@inzpro/domain/modules/oral-study/oral-study-session'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Effect, type Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { OralStudySession } from '../../domain/session/OralStudySession.js'
import type { SessionEvent } from '../../domain/session/OralStudySessionEvent.js'
import type { NewStudySession } from '../../domain/session/StudySession.js'

export type UnfinishedSession = {
  readonly id: OralStudySessionId
  readonly currentPosition: SessionQuestionPosition
}

export type SessionKey = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly sessionId: OralStudySessionId
}

export class StudySessionRepository extends Context.Service<
  StudySessionRepository,
  {
    readonly findUnfinished: (
      userId: UserId,
      pathId: QualificationPathId,
      kind: StudySessionKind,
      categoryId: Option.Option<OralQuestionCategoryId>,
    ) => Effect.Effect<Option.Option<UnfinishedSession>, InfrastructureError>
    readonly create: (
      session: NewStudySession,
    ) => Effect.Effect<OralStudySessionId, InfrastructureError>
    readonly find: (
      key: SessionKey,
    ) => Effect.Effect<Option.Option<OralStudySession>, InfrastructureError>
    readonly save: (
      sessionId: OralStudySessionId,
      events: ReadonlyArray<SessionEvent>,
    ) => Effect.Effect<void, InfrastructureError>
    readonly deletePath: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/oral-study/StudySessionRepository') {}
