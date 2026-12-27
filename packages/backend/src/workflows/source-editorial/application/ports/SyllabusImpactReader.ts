import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { BlueprintSection, PathQuestion } from '../../domain/SyllabusAdvisoryPolicy.js'

export class SyllabusImpactReader extends Context.Service<
  SyllabusImpactReader,
  {
    readonly questions: (
      pathId: QualificationPathId,
      documentIds: ReadonlyArray<ReferenceDocumentId>,
    ) => Effect.Effect<ReadonlyArray<PathQuestion>, InfrastructureError>
    readonly blueprintSections: (
      pathId: QualificationPathId,
    ) => Effect.Effect<ReadonlyArray<BlueprintSection>, InfrastructureError>
  }
>()('backend/source-editorial/SyllabusImpactReader') {}
