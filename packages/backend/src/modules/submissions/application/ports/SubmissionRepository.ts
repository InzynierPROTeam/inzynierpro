import type { Uuid } from '@inzpro/domain/common/id'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type { EditorReply, SubmissionStatus } from '@inzpro/domain/modules/submissions/submission'
import { Context, type Effect, type Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { AppReport, NewAppReport } from '../../domain/AppReport.js'
import type { NewQuestionReport, QuestionReport } from '../../domain/QuestionReport.js'
import type {
  NewRecalledQuestionSet,
  RecalledQuestionSet,
} from '../../domain/RecalledQuestionSet.js'
import type {
  LockedSubmission,
  SubmissionReceipt,
  SubmissionReference,
} from '../../domain/Submission.js'

type Stored<A> = Effect.Effect<A, InfrastructureError>

export class SubmissionRepository extends Context.Service<
  SubmissionRepository,
  {
    readonly addQuestionReport: (
      userId: UserId,
      pathId: QualificationPathId,
      report: NewQuestionReport,
      receipt: SubmissionReceipt,
    ) => Stored<Option.Option<QuestionReport>>
    readonly addAppReport: (
      userId: UserId,
      report: NewAppReport,
      receipt: SubmissionReceipt,
    ) => Stored<Option.Option<AppReport>>
    readonly findAppReport: (userId: UserId, submissionId: Uuid) => Stored<Option.Option<AppReport>>
    readonly addRecalledQuestionSet: (
      userId: UserId,
      pathId: QualificationPathId,
      set: NewRecalledQuestionSet,
      receipt: SubmissionReceipt,
    ) => Stored<Option.Option<RecalledQuestionSet>>
    readonly findRecalledQuestionSet: (
      userId: UserId,
      submissionId: Uuid,
    ) => Stored<Option.Option<RecalledQuestionSet>>
    readonly lock: (submission: SubmissionReference) => Stored<Option.Option<LockedSubmission>>
    readonly changeStatus: (
      submission: SubmissionReference,
      status: SubmissionStatus,
      editorReply: Option.Option<EditorReply>,
    ) => Stored<boolean>
    readonly lockByAuthor: (userId: UserId) => Stored<void>
    readonly anonymizeAuthor: (userId: UserId) => Stored<void>
  }
>()('backend/submissions/SubmissionRepository') {}
