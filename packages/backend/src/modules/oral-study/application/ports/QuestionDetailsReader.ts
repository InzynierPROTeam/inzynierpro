import type { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Effect, type Option } from 'effect'
import type { StudyDay } from '~backend/modules/learning/public.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { QuestionDetails } from '../../domain/QuestionDetails.js'

export class QuestionDetailsReader extends Context.Service<
  QuestionDetailsReader,
  {
    readonly find: (
      userId: UserId,
      pathId: QualificationPathId,
      questionId: OralQuestionId,
      districtChamberId: Option.Option<DistrictChamberId>,
      today: StudyDay,
    ) => Effect.Effect<Option.Option<QuestionDetails>, InfrastructureError>
  }
>()('backend/oral-study/QuestionDetailsReader') {}
