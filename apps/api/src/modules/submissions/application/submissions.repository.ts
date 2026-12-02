import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type { QuestionReportId } from '@inzpro/domain/modules/submissions/question-report'
import type { EditorReply, SubmissionStatus } from '@inzpro/domain/modules/submissions/submission'
import { Context, type DateTime, type Effect, type Option } from 'effect'
import type {
  NewQuestionReport,
  QuestionReport,
} from '~api/modules/submissions/domain/question-report.model.js'
import type {
  NewRecalledQuestionSet,
  RecalledQuestionSet,
} from '~api/modules/submissions/domain/recalled-question-set.model.js'

import type { SubmissionsWriteError } from './errors.js'

export class SubmissionsRepository extends Context.Service<
  SubmissionsRepository,
  {
    readonly addQuestionReport: (
      userId: UserId,
      pathId: QualificationPathId,
      report: NewQuestionReport,
      createdAt: DateTime.Utc,
    ) => Effect.Effect<Option.Option<QuestionReport>, SubmissionsWriteError>
    readonly addRecalledQuestionSet: (
      userId: UserId,
      pathId: QualificationPathId,
      recalledSet: NewRecalledQuestionSet,
      createdAt: DateTime.Utc,
    ) => Effect.Effect<RecalledQuestionSet, SubmissionsWriteError>
    readonly changeQuestionReportStatus: (
      id: QuestionReportId,
      status: SubmissionStatus,
      editorReply: Option.Option<EditorReply>,
    ) => Effect.Effect<void, SubmissionsWriteError>
  }
>()('api/modules/submissions/SubmissionsRepository') {}
