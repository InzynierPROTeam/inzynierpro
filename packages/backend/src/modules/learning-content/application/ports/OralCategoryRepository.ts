import type {
  documentOralCategory,
  OralQuestionCategoryId,
  OralSubcategoryId,
} from '@inzpro/domain/modules/learning-content/oral-question-category'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { OralCategoryDetails } from '../../domain/ManagedOralCategory.js'

type Write = Effect.Effect<void, InfrastructureError>

export class OralCategoryRepository extends Context.Service<
  OralCategoryRepository,
  {
    readonly appendChild: (
      categoryId: OralQuestionCategoryId,
      name: string,
    ) => Effect.Effect<{ readonly id: OralSubcategoryId }, InfrastructureError>
    readonly documentRoot: (
      kind: typeof documentOralCategory,
      documentId: ReferenceDocumentId,
      name: string,
    ) => Effect.Effect<{ readonly id: OralQuestionCategoryId }, InfrastructureError>
    readonly create: (
      details: OralCategoryDetails,
    ) => Effect.Effect<{ readonly id: OralQuestionCategoryId }, InfrastructureError>
    readonly lock: (id: OralQuestionCategoryId) => Effect.Effect<boolean, InfrastructureError>
    readonly lockPath: (pathId: QualificationPathId) => Write
    readonly edit: (id: OralQuestionCategoryId, details: OralCategoryDetails) => Write
    readonly isUsed: (id: OralQuestionCategoryId) => Effect.Effect<boolean, InfrastructureError>
    readonly remove: (id: OralQuestionCategoryId) => Write
    readonly pathIds: (
      id: OralQuestionCategoryId,
    ) => Effect.Effect<ReadonlyArray<QualificationPathId>, InfrastructureError>
    readonly assign: (pathId: QualificationPathId, id: OralQuestionCategoryId) => Write
    readonly unassign: (pathId: QualificationPathId, id: OralQuestionCategoryId) => Write
    readonly pathCategoryIds: (
      pathId: QualificationPathId,
    ) => Effect.Effect<ReadonlyArray<OralQuestionCategoryId>, InfrastructureError>
    readonly reorder: (
      pathId: QualificationPathId,
      ids: ReadonlyArray<OralQuestionCategoryId>,
    ) => Write
  }
>()('backend/learning-content/OralCategoryRepository') {}
