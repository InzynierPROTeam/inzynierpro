import type { UserId } from '@inzpro/domain/modules/identity/user'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { PreparationAccessService } from '~backend/modules/preparation/public.js'

import * as ExamBlueprintPolicy from '../domain/ExamBlueprintPolicy.js'
import { ExamBlueprintReader } from './ports/ExamBlueprintReader.js'
import { MockExamAttemptReader } from './ports/MockExamAttemptReader.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
}

export const execute = Effect.fn('GetMockExamPreviewQuery.execute')(function* ({
  userId,
  pathId,
}: Input) {
  const examBlueprintReader = yield* ExamBlueprintReader
  const mockExamAttemptReader = yield* MockExamAttemptReader
  const preparationAccessService = yield* PreparationAccessService

  yield* preparationAccessService.require(userId, pathId, { part: writtenExamAccess })

  const blueprint = yield* examBlueprintReader.assignedTo(pathId)

  const availability = Option.isSome(blueprint)
    ? yield* examBlueprintReader.availability({
        pathId,
        blueprintId: blueprint.value.id,
        version: blueprint.value.version,
      })
    : []

  return {
    qualificationPathId: pathId,
    blueprint: Option.map(blueprint, current => ({
      ...current,
      sections: current.sections.map(section => ({
        ...section,
        availableQuestionCount: ExamBlueprintPolicy.availableQuestionCountOf(
          availability,
          section.position,
        ),
      })),
    })),
    unavailableReason: ExamBlueprintPolicy.unavailableReasonOf(blueprint, availability),
    unfinishedAttempt: yield* mockExamAttemptReader.unfinished(userId, pathId),
  }
})
