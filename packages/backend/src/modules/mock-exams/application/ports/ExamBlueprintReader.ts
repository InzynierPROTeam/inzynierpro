import type { OffsetPage } from '@inzpro/domain/common/pagination'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import type { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import type {
  ExamBlueprintId,
  ExamBlueprintVersion,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Effect, type Option } from 'effect'
import type { OffsetPageRequest } from '~backend/runtime/database/OffsetPagination.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { ExamBlueprint, SectionAvailability } from '../../domain/ExamBlueprint.js'
import type { ExamCandidate } from '../../domain/ExamDrawPolicy.js'
import type { ManagedExamBlueprint, PathScopeDocument } from '../../domain/ManagedExamBlueprint.js'

type PathBlueprint = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly blueprintId: ExamBlueprintId
  readonly version: ExamBlueprintVersion
}

export class ExamBlueprintReader extends Context.Service<
  ExamBlueprintReader,
  {
    readonly assignedTo: (
      pathId: QualificationPathId,
    ) => Effect.Effect<Option.Option<ExamBlueprint>, InfrastructureError>
    readonly managedPage: (
      request: OffsetPageRequest<never>,
    ) => Effect.Effect<OffsetPage<ManagedExamBlueprint>, InfrastructureError>
    readonly managed: (
      blueprintId: ExamBlueprintId,
    ) => Effect.Effect<Option.Option<ManagedExamBlueprint>, InfrastructureError>
    readonly scopeDocuments: (
      pathIds: ReadonlyArray<QualificationPathId>,
    ) => Effect.Effect<ReadonlyArray<PathScopeDocument>, InfrastructureError>
    readonly pathAvailability: (request: {
      readonly pathId: QualificationPathId
      readonly blueprintId: ExamBlueprintId
      readonly version: ExamBlueprintVersion
    }) => Effect.Effect<ReadonlyArray<SectionAvailability>, InfrastructureError>
    readonly availability: (
      blueprint: PathBlueprint,
    ) => Effect.Effect<ReadonlyArray<SectionAvailability>, InfrastructureError>
    readonly candidates: (
      blueprint: PathBlueprint,
    ) => Effect.Effect<ReadonlyArray<ExamCandidate>, InfrastructureError>
    readonly answerIds: (revisionIds: ReadonlyArray<QuestionRevisionId>) => Effect.Effect<
      ReadonlyArray<{
        readonly questionRevisionId: QuestionRevisionId
        readonly answerId: QuestionAnswerId
      }>,
      InfrastructureError
    >
  }
>()('backend/mock-exams/ExamBlueprintReader') {}
