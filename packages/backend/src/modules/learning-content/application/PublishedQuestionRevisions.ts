import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, Effect, Layer } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  QuestionContentRevision,
  QuestionContentRevisionText,
} from '../domain/QuestionContentRevision.js'
import { QuestionRevisionReader } from './ports/QuestionRevisionReader.js'

export class PublishedQuestionRevisions extends Context.Service<
  PublishedQuestionRevisions,
  {
    readonly isPublishedOnPath: (
      pathId: QualificationPathId,
      revision: QuestionContentRevision,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly texts: (
      revisions: ReadonlyArray<QuestionContentRevision>,
    ) => Effect.Effect<ReadonlyArray<QuestionContentRevisionText>, InfrastructureError>
  }
>()('backend/learning-content/PublishedQuestionRevisions') {
  static readonly layer = Layer.effect(
    PublishedQuestionRevisions,
    Effect.gen(function* () {
      const questionRevisionReader = yield* QuestionRevisionReader

      return PublishedQuestionRevisions.of({
        isPublishedOnPath: Effect.fn(
          'LearningContent.PublishedQuestionRevisions.isPublishedOnPath',
        )((pathId, revision) => questionRevisionReader.isPublishedOnPath(pathId, revision)),
        texts: Effect.fn('LearningContent.PublishedQuestionRevisions.texts')(revisions =>
          questionRevisionReader.texts(revisions),
        ),
      })
    }),
  )
}
