import type { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import type { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Context, Layer } from 'effect'

import type { QuestionReference } from '../domain/question-reference.model.js'
import { withExcerpt } from '../domain/reference-excerpt.rules.js'
import type { LearningContentReadError } from './errors.js'
import { QuestionReferenceReader } from './question-reference.reader.js'

export class QuestionReferencesService extends Context.Service<
  QuestionReferencesService,
  {
    readonly written: (
      pathId: QualificationPathId,
      revisionId: QuestionRevisionId,
    ) => Effect.Effect<ReadonlyArray<QuestionReference>, LearningContentReadError>
    readonly oral: (
      pathId: QualificationPathId,
      revisionId: OralRevisionId,
    ) => Effect.Effect<ReadonlyArray<QuestionReference>, LearningContentReadError>
  }
>()('api/modules/learning-content/QuestionReferencesService') {
  static readonly layer = Layer.effect(
    QuestionReferencesService,
    Effect.gen(function* () {
      const questionReferenceReader = yield* QuestionReferenceReader

      return QuestionReferencesService.of({
        written: Effect.fn('QuestionReferencesService.written')((pathId, revisionId) =>
          questionReferenceReader
            .writtenRevisionReferences(pathId, revisionId)
            .pipe(Effect.map(cited => cited.map(withExcerpt))),
        ),
        oral: Effect.fn('QuestionReferencesService.oral')((pathId, revisionId) =>
          questionReferenceReader
            .oralRevisionReferences(pathId, revisionId)
            .pipe(Effect.map(cited => cited.map(withExcerpt))),
        ),
      })
    }),
  )
}
