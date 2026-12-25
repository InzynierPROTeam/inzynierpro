import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Effect } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  QuestionContentRevision,
  QuestionContentRevisionText,
} from '../../domain/QuestionContentRevision.js'

export class QuestionRevisionReader extends Context.Service<
  QuestionRevisionReader,
  {
    readonly isPublishedOnPath: (
      pathId: QualificationPathId,
      revision: QuestionContentRevision,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly texts: (
      revisions: ReadonlyArray<QuestionContentRevision>,
    ) => Effect.Effect<ReadonlyArray<QuestionContentRevisionText>, InfrastructureError>
  }
>()('backend/learning-content/QuestionRevisionReader') {}
