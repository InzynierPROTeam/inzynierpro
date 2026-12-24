import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type { StudySessionKind } from '@inzpro/domain/modules/learning/study-session'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, type Option } from 'effect'
import { PreparationAccessService } from '~backend/modules/preparation/public.js'

import { StudySessionReader } from './ports/StudySessionReader.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly kind: StudySessionKind
  readonly documentId: Option.Option<ReferenceDocumentId>
}

export const execute = Effect.fn('GetUnfinishedSessionQuery.execute')(function* ({
  userId,
  pathId,
  kind,
  documentId,
}: Input) {
  const preparationAccessService = yield* PreparationAccessService
  yield* preparationAccessService.require(userId, pathId, { part: writtenExamAccess })
  const studySessionReader = yield* StudySessionReader

  return yield* studySessionReader.unfinished(userId, pathId, kind, documentId)
})
