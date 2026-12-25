import type { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import type { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Effect, type Option } from 'effect'
import type { ReviewQueue, StudyMoment } from '~backend/modules/learning/public.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { SessionCandidate } from '../../domain/StudyMaterial.js'

export class ReviewQueueReader extends Context.Service<
  ReviewQueueReader,
  {
    readonly queue: (
      userId: UserId,
      pathId: QualificationPathId,
      categoryId: Option.Option<OralQuestionCategoryId>,
      moment: StudyMoment,
      reportedIn: Option.Option<DistrictChamberId>,
    ) => Effect.Effect<ReviewQueue, InfrastructureError>
    readonly candidates: (
      userId: UserId,
      pathId: QualificationPathId,
      categoryId: Option.Option<OralQuestionCategoryId>,
      moment: StudyMoment,
      limit: QuestionCount,
      reportedIn: Option.Option<DistrictChamberId>,
    ) => Effect.Effect<ReadonlyArray<SessionCandidate>, InfrastructureError>
  }
>()('backend/oral-study/ReviewQueueReader') {}
