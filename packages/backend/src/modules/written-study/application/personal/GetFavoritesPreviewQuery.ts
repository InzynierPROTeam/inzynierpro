import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { PreparationAccess } from '~backend/modules/preparation/public.js'

import type { FavoritesPreview } from '../../domain/SessionPreview.js'
import * as SessionSettingsPolicy from '../../domain/SessionSettingsPolicy.js'
import { PersonalQuestionReader } from '../ports/PersonalQuestionReader.js'
import { StudyMaterialReader } from '../ports/StudyMaterialReader.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly documentId: Option.Option<ReferenceDocumentId>
}

export const execute = Effect.fn('WrittenStudy.GetFavoritesPreviewQuery.execute')(function* ({
  userId,
  pathId,
  documentId,
}: Input) {
  const preparationAccess = yield* PreparationAccess
  yield* preparationAccess.require(userId, pathId, { part: writtenExamAccess })
  const studyMaterialReader = yield* StudyMaterialReader
  const personalQuestionReader = yield* PersonalQuestionReader

  const document = yield* Effect.transposeOption(
    Option.map(documentId, id => studyMaterialReader.pathDocument(userId, pathId, id)),
  )

  if (Option.isSome(document) && Option.isNone(document.value)) {
    return Option.none()
  }

  const favoriteQuestionCount = yield* personalQuestionReader.favoriteCount(
    userId,
    pathId,
    documentId,
  )

  return Option.some<FavoritesPreview>({
    qualificationPathId: pathId,
    document: Option.flatten(document),
    favoriteQuestionCount,
    settings: SessionSettingsPolicy.favoritesSessionSettings(favoriteQuestionCount),
  })
})
