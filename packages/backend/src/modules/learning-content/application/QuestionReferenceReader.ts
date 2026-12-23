import type { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import type { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { type Array as Arr, Context, type Effect } from 'effect'
import type { CitedQuestionReference } from '~backend/modules/learning-content/domain/QuestionReferenceModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export class QuestionReferenceReader extends Context.Service<
  QuestionReferenceReader,
  {
    readonly writtenRevisionReferences: (
      pathId: QualificationPathId,
      revisionIds: Arr.NonEmptyReadonlyArray<QuestionRevisionId>,
    ) => Effect.Effect<
      ReadonlyMap<QuestionRevisionId, ReadonlyArray<CitedQuestionReference>>,
      InfrastructureError
    >
    readonly oralRevisionReferences: (
      pathId: QualificationPathId,
      revisionIds: Arr.NonEmptyReadonlyArray<OralRevisionId>,
    ) => Effect.Effect<
      ReadonlyMap<OralRevisionId, ReadonlyArray<CitedQuestionReference>>,
      InfrastructureError
    >
  }
>()('api/modules/learning-content/QuestionReferenceReader') {}
