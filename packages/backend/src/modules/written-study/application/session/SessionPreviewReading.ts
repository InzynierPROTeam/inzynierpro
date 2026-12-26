import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { currentLearningRound, isNewLearningRound } from '~backend/modules/learning/public.js'

import type { SessionPreview } from '../../domain/SessionPreview.js'
import * as SessionSettingsPolicy from '../../domain/SessionSettingsPolicy.js'
import { StudyMaterialReader } from '../ports/StudyMaterialReader.js'

export const readSessionPreview = Effect.fn(
  'WrittenStudy.SessionPreviewReading.readSessionPreview',
)(function* (
  userId: UserId,
  pathId: QualificationPathId,
  documentId: Option.Option<ReferenceDocumentId>,
  fromDocumentId: Option.Option<ReferenceDocumentId>,
) {
  const studyMaterialReader = yield* StudyMaterialReader
  const progress = yield* studyMaterialReader.learningRound(userId, pathId)
  const round = currentLearningRound(progress)

  const found = yield* Option.match(documentId, {
    onNone: () =>
      studyMaterialReader.nextDocument(userId, pathId, {
        round,
        fromDocumentId,
        skipsStartDocument: isNewLearningRound(progress),
      }),
    onSome: id => studyMaterialReader.document(userId, pathId, round, id),
  })

  return Option.map(found, (document): SessionPreview => {
    const pool = SessionSettingsPolicy.sessionQuestionPool(document)

    return {
      qualificationPathId: pathId,
      document,
      mode: 'written-study',
      questionSelection: pool.selection,
      availableQuestionCount: pool.questionCount,
      settings: SessionSettingsPolicy.writtenStudySettings(pool.questionCount),
    }
  })
})
