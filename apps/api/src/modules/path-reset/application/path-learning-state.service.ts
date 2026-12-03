import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import { MockExamRepository } from '~api/modules/mock-exams/application/mock-exam.repository.js'
import { OralStudyRepository } from '~api/modules/oral-study/application/oral-study.repository.js'
import { QualificationChecklistRepository } from '~api/modules/qualification-process/application/qualification-checklist.repository.js'
import { StudyRepository } from '~api/modules/written-study/application/study.repository.js'

export const deletePathLearningState = Effect.fn('PathReset.deletePathLearningState')(function* (
  userId: UserId,
  pathId: QualificationPathId,
) {
  const studyRepository = yield* StudyRepository
  const oralStudyRepository = yield* OralStudyRepository
  const mockExamRepository = yield* MockExamRepository
  const qualificationChecklistRepository = yield* QualificationChecklistRepository

  yield* mockExamRepository.resetPath(userId, pathId)
  yield* studyRepository.resetPath(userId, pathId)
  yield* oralStudyRepository.resetPath(userId, pathId)
  yield* qualificationChecklistRepository.resetPath(userId, pathId)
})
