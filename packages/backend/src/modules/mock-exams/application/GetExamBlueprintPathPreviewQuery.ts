import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ExamBlueprintId } from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'

import * as ExamBlueprintPolicy from '../domain/ExamBlueprintPolicy.js'
import { ExamBlueprintNotFound } from './MockExamApplicationErrors.js'
import { ExamBlueprintReader } from './ports/ExamBlueprintReader.js'

type Input = {
  readonly actorId: UserId
  readonly blueprintId: ExamBlueprintId
  readonly pathId: QualificationPathId
}

export const execute = Effect.fn('MockExams.GetExamBlueprintPathPreviewQuery.execute')(function* (
  input: Input,
) {
  const staffAccess = yield* StaffAccess
  const examBlueprintReader = yield* ExamBlueprintReader

  yield* staffAccess.require(input.actorId, sourcesManagePermission)

  const found = yield* examBlueprintReader.managed(input.blueprintId)

  if (Option.isNone(found)) {
    return yield* new ExamBlueprintNotFound()
  }

  const blueprint = found.value

  const onPath = yield* examBlueprintReader.scopeDocuments([input.pathId])

  const availability = yield* examBlueprintReader.pathAvailability({
    pathId: input.pathId,
    blueprintId: blueprint.id,
    version: blueprint.version,
  })

  return {
    violation: ExamBlueprintPolicy.violationOf(ExamBlueprintPolicy.draftOf(blueprint), [
      onPath.map(document => document.documentId),
    ]),
    sections: blueprint.sections.map(({ position, name, questionCount }) => ({
      position,
      name,
      questionCount,
      availableQuestionCount: ExamBlueprintPolicy.availableQuestionCountOf(availability, position),
    })),
  }
})
