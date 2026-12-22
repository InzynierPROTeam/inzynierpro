import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Effect } from 'effect'
import type {
  QuestionContentRevision,
  QuestionContentRevisionText,
} from '~backend/modules/learning-content/domain/QuestionContentRevisionModel.js'

import type { LearningContentReadError } from './Errors.js'

export class QuestionContentRevisionReader extends Context.Service<
  QuestionContentRevisionReader,
  {
    readonly isPublishedOnPath: (
      pathId: QualificationPathId,
      revision: QuestionContentRevision,
    ) => Effect.Effect<boolean, LearningContentReadError>
    readonly texts: (
      revisions: ReadonlyArray<QuestionContentRevision>,
    ) => Effect.Effect<ReadonlyArray<QuestionContentRevisionText>, LearningContentReadError>
  }
>()('api/modules/learning-content/QuestionContentRevisionReader') {}
