import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Effect } from 'effect'
import type {
  QuestionContentRevision,
  QuestionContentRevisionText,
} from '~backend/modules/learning-content/domain/QuestionContentRevisionModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export class QuestionContentRevisionReader extends Context.Service<
  QuestionContentRevisionReader,
  {
    readonly isPublishedOnPath: (
      pathId: QualificationPathId,
      revision: QuestionContentRevision,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly texts: (
      revisions: ReadonlyArray<QuestionContentRevision>,
    ) => Effect.Effect<ReadonlyArray<QuestionContentRevisionText>, InfrastructureError>
  }
>()('api/modules/learning-content/QuestionContentRevisionReader') {}
