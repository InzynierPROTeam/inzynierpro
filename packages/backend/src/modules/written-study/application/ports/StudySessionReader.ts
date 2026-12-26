import type { CursorPage } from '@inzpro/domain/common/pagination'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type {
  SessionQuestionPosition,
  StudySessionId,
  StudySessionKind,
} from '@inzpro/domain/modules/learning/study-session'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Effect, type Option } from 'effect'
import type {
  CursorPageRequest,
  InvalidCursor,
} from '~backend/runtime/database/CursorPagination.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  SessionQuestion,
  SessionQuestionResult,
  StudySession,
  StudySessionResultCounts,
} from '../../domain/session/StudySession.js'
import type { SessionKey } from './StudySessionRepository.js'

export class StudySessionReader extends Context.Service<
  StudySessionReader,
  {
    readonly find: (
      key: SessionKey,
    ) => Effect.Effect<Option.Option<StudySession>, InfrastructureError>
    readonly unfinished: (
      userId: UserId,
      pathId: QualificationPathId,
      kind: StudySessionKind,
      documentId: Option.Option<ReferenceDocumentId>,
    ) => Effect.Effect<Option.Option<StudySession>, InfrastructureError>
    readonly latest: (
      userId: UserId,
      pathId: QualificationPathId,
      kind: StudySessionKind,
      documentId: Option.Option<ReferenceDocumentId>,
    ) => Effect.Effect<Option.Option<StudySession>, InfrastructureError>
    readonly latestUnfinished: (
      userId: UserId,
      pathId: QualificationPathId,
      kind: StudySessionKind,
    ) => Effect.Effect<Option.Option<StudySession>, InfrastructureError>
    readonly question: (
      key: SessionKey,
      position: SessionQuestionPosition,
    ) => Effect.Effect<Option.Option<SessionQuestion>, InfrastructureError>
    readonly results: (
      key: SessionKey,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<SessionQuestionResult>, InfrastructureError | InvalidCursor>
    readonly resultCounts: (
      sessionId: StudySessionId,
    ) => Effect.Effect<StudySessionResultCounts, InfrastructureError>
  }
>()('backend/written-study/StudySessionReader') {}
