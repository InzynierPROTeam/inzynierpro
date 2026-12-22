import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Effect } from 'effect'
import type {
  QuestionContentRevision,
  QuestionContentRevisionText,
} from '~api/modules/learning-content/domain/question-content-revision.model.js'

import type { LearningContentReadError } from './errors.js'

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
