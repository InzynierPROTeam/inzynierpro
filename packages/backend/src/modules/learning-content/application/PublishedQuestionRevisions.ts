import { Context, Effect, Layer } from 'effect'

import { QuestionRevisionReader } from './ports/QuestionRevisionReader.js'

export class PublishedQuestionRevisions extends Context.Service<
  PublishedQuestionRevisions,
  (typeof QuestionRevisionReader)['Service']
>()('backend/learning-content/PublishedQuestionRevisions') {
  static readonly layer = Layer.effect(
    PublishedQuestionRevisions,
    Effect.gen(function* () {
      const questionRevisionReader = yield* QuestionRevisionReader

      return PublishedQuestionRevisions.of({
        isPublishedOnPath: Effect.fn('PublishedQuestionRevisions.isPublishedOnPath')(
          (pathId, revision) => questionRevisionReader.isPublishedOnPath(pathId, revision),
        ),
        texts: Effect.fn('PublishedQuestionRevisions.texts')(revisions =>
          questionRevisionReader.texts(revisions),
        ),
      })
    }),
  )
}
