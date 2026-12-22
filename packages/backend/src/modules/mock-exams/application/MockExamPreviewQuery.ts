import type { UserId } from '@inzpro/domain/modules/identity/user'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { MockExamReader } from '~backend/modules/mock-exams/application/MockExamReader.js'
import type { ExamBlueprintPreview } from '~backend/modules/mock-exams/domain/ExamBlueprintModel.js'
import { examUnavailableReason } from '~backend/modules/mock-exams/domain/ExamBlueprintRules.js'
import { requirePathAccess } from '~backend/modules/preparation/application/PathAccessPolicy.js'

export const getMockExamPreview = Effect.fn('MockExams.getMockExamPreview')(function* (
  userId: UserId,
  pathId: QualificationPathId,
) {
  yield* requirePathAccess(userId, pathId, { part: writtenExamAccess })
  const mockExamReader = yield* MockExamReader
  const found = yield* mockExamReader.pathBlueprint(pathId)

  const blueprint = yield* Effect.transposeOption(
    Option.map(found, current =>
      Effect.map(
        mockExamReader.sectionEligibility(pathId, current.id, current.version),
        (eligibility): ExamBlueprintPreview => ({
          ...current,
          sections: current.sections.map(section => ({
            ...section,
            availableQuestionCount:
              eligibility.find(({ position }) => position === section.position)
                ?.availableQuestionCount ?? QuestionCount.make(0),
          })),
        }),
      ),
    ),
  )

  return {
    qualificationPathId: pathId,
    blueprint,
    unavailableReason: examUnavailableReason(blueprint),
    unfinishedAttempt: yield* mockExamReader.unfinishedAttempt(userId, pathId),
  }
})
