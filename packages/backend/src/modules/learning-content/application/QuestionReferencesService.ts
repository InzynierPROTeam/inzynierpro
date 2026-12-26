import type { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import type { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Array as Arr, Effect, Context, Layer } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { CitedQuestionReference, QuestionReference } from '../domain/QuestionReference.js'
import * as ReferenceExcerptPolicy from '../domain/ReferenceExcerptPolicy.js'
import { QuestionReferenceReader } from './ports/QuestionReferenceReader.js'

export class QuestionReferencesService extends Context.Service<
  QuestionReferencesService,
  {
    readonly written: (
      pathId: QualificationPathId,
      revisionId: QuestionRevisionId,
    ) => Effect.Effect<ReadonlyArray<QuestionReference>, InfrastructureError>
    readonly writtenMany: (
      pathId: QualificationPathId,
      revisionIds: ReadonlyArray<QuestionRevisionId>,
    ) => Effect.Effect<
      ReadonlyMap<QuestionRevisionId, ReadonlyArray<QuestionReference>>,
      InfrastructureError
    >
    readonly oral: (
      pathId: QualificationPathId,
      revisionId: OralRevisionId,
    ) => Effect.Effect<ReadonlyArray<QuestionReference>, InfrastructureError>
  }
>()('backend/learning-content/QuestionReferencesService') {
  static readonly layer = Layer.effect(
    QuestionReferencesService,
    Effect.gen(function* () {
      const questionReferenceReader = yield* QuestionReferenceReader

      const writtenMany = Effect.fn('LearningContent.QuestionReferencesService.writtenMany')(
        function* (pathId: QualificationPathId, revisionIds: ReadonlyArray<QuestionRevisionId>) {
          const cited = Arr.isReadonlyArrayNonEmpty(revisionIds)
            ? yield* questionReferenceReader.writtenRevisionReferences(pathId, revisionIds)
            : new Map<QuestionRevisionId, ReadonlyArray<CitedQuestionReference>>()

          return new Map(
            [...cited].map(([revisionId, references]) => [
              revisionId,
              references.map(ReferenceExcerptPolicy.withExcerpt),
            ]),
          )
        },
      )

      return QuestionReferencesService.of({
        written: Effect.fn('LearningContent.QuestionReferencesService.written')(
          (pathId, revisionId) =>
            writtenMany(pathId, [revisionId]).pipe(
              Effect.map(references => references.get(revisionId) ?? []),
            ),
        ),
        writtenMany,
        oral: Effect.fn('LearningContent.QuestionReferencesService.oral')((pathId, revisionId) =>
          questionReferenceReader
            .oralRevisionReferences(pathId, [revisionId])
            .pipe(
              Effect.map(cited =>
                (cited.get(revisionId) ?? []).map(ReferenceExcerptPolicy.withExcerpt),
              ),
            ),
        ),
      })
    }),
  )
}
