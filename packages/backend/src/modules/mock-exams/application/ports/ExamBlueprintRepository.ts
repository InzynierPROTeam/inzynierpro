import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type {
  ExamBlueprintId,
  ExamBlueprintVersion,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Effect, type Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { ExamBlueprint, ExamBlueprintDraft } from '../../domain/ExamBlueprint.js'

export class ExamBlueprintRepository extends Context.Service<
  ExamBlueprintRepository,
  {
    readonly nextId: Effect.Effect<ExamBlueprintId, InfrastructureError>
    readonly createIfMissing: (
      blueprintId: ExamBlueprintId,
    ) => Effect.Effect<void, InfrastructureError>
    readonly lock: (blueprintId: ExamBlueprintId) => Effect.Effect<void, InfrastructureError>
    readonly latest: (
      blueprintId: ExamBlueprintId,
    ) => Effect.Effect<Option.Option<ExamBlueprint>, InfrastructureError>
    readonly assignedPaths: (
      blueprintId: ExamBlueprintId,
    ) => Effect.Effect<ReadonlyArray<QualificationPathId>, InfrastructureError>
    readonly pathDocumentIds: (
      pathId: QualificationPathId,
    ) => Effect.Effect<ReadonlyArray<ReferenceDocumentId>, InfrastructureError>
    readonly addVersion: (
      blueprintId: ExamBlueprintId,
      version: ExamBlueprintVersion,
      draft: ExamBlueprintDraft,
    ) => Effect.Effect<void, InfrastructureError>
    readonly assign: (
      pathId: QualificationPathId,
      blueprintId: ExamBlueprintId,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/mock-exams/ExamBlueprintRepository') {}
