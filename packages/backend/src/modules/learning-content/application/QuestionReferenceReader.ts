import type { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import type { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Effect } from 'effect'
import type { CitedQuestionReference } from '~backend/modules/learning-content/domain/QuestionReferenceModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export class QuestionReferenceReader extends Context.Service<
  QuestionReferenceReader,
  {
    readonly writtenRevisionReferences: (
      pathId: QualificationPathId,
      revisionId: QuestionRevisionId,
    ) => Effect.Effect<ReadonlyArray<CitedQuestionReference>, InfrastructureError>
    readonly oralRevisionReferences: (
      pathId: QualificationPathId,
      revisionId: OralRevisionId,
    ) => Effect.Effect<ReadonlyArray<CitedQuestionReference>, InfrastructureError>
  }
>()('api/modules/learning-content/QuestionReferenceReader') {}
