import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type {
  SessionQuestionPosition,
  StudySessionId,
  StudySessionKind,
} from '@inzpro/domain/modules/learning/study-session'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Effect, type Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { NewStudySession } from '../../domain/session/StudySession.js'
import type { WrittenStudySession } from '../../domain/session/WrittenStudySession.js'
import type { SessionEvent } from '../../domain/session/WrittenStudySessionEvent.js'

export type UnfinishedSession = {
  readonly id: StudySessionId
  readonly currentPosition: SessionQuestionPosition
}

export type SessionKey = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly sessionId: StudySessionId
}

export class StudySessionRepository extends Context.Service<
  StudySessionRepository,
  {
    readonly findUnfinished: (
      userId: UserId,
      pathId: QualificationPathId,
      kind: StudySessionKind,
      documentId: Option.Option<ReferenceDocumentId>,
    ) => Effect.Effect<Option.Option<UnfinishedSession>, InfrastructureError>
    readonly create: (
      session: NewStudySession,
    ) => Effect.Effect<StudySessionId, InfrastructureError>
    readonly find: (
      key: SessionKey,
      optionsAt: Option.Option<SessionQuestionPosition>,
    ) => Effect.Effect<Option.Option<WrittenStudySession>, InfrastructureError>
    readonly save: (
      sessionId: StudySessionId,
      events: ReadonlyArray<SessionEvent>,
    ) => Effect.Effect<void, InfrastructureError>
    readonly deletePath: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/written-study/StudySessionRepository') {}
