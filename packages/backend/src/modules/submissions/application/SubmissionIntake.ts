import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import {
  inReviewSubmission,
  receivedSubmission,
} from '@inzpro/domain/modules/submissions/submission'
import { Context, DateTime, Effect, Layer, Option } from 'effect'
import { PublishedQuestionRevisions } from '~backend/modules/learning-content/public.js'
import { ExamCalendar } from '~backend/modules/qualifications/public.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { AppReport, NewAppReport } from '../domain/AppReport.js'
import type { NewQuestionReport, ReportedQuestionReport } from '../domain/QuestionReport.js'
import type {
  NewRecalledQuestionSet,
  ReportedRecalledQuestionSet,
} from '../domain/RecalledQuestionSet.js'
import { QuestionAlreadyReported, SubmissionIdReused } from '../domain/SubmissionErrors.js'
import * as SubmissionPolicy from '../domain/SubmissionPolicy.js'
import { SubmissionRepository } from './ports/SubmissionRepository.js'
import { describeQuestionReports, describeRecalledSet } from './SubmissionDescription.js'

export class SubmissionIntake extends Context.Service<
  SubmissionIntake,
  {
    readonly receiveQuestionReport: (
      author: UserId,
      pathId: QualificationPathId,
      report: NewQuestionReport,
      isInReview: boolean,
    ) => Effect.Effect<ReportedQuestionReport, InfrastructureError | QuestionAlreadyReported>
    readonly receiveAppReport: (
      author: UserId,
      report: NewAppReport,
    ) => Effect.Effect<
      { readonly report: AppReport; readonly isNew: boolean },
      InfrastructureError | SubmissionIdReused
    >
    readonly receiveRecalledSet: (
      author: UserId,
      pathId: QualificationPathId,
      set: NewRecalledQuestionSet,
    ) => Effect.Effect<
      { readonly reported: ReportedRecalledQuestionSet; readonly isNew: boolean },
      InfrastructureError | SubmissionIdReused
    >
  }
>()('backend/submissions/SubmissionIntake') {
  static readonly layer = Layer.effect(
    SubmissionIntake,
    Effect.gen(function* () {
      const submissionRepository = yield* SubmissionRepository
      const publishedQuestionRevisions = yield* PublishedQuestionRevisions
      const examCalendar = yield* ExamCalendar

      return SubmissionIntake.of({
        receiveQuestionReport: Effect.fn('Submissions.SubmissionIntake.receiveQuestionReport')(
          function* (author, pathId, report, isInReview) {
            const added = yield* submissionRepository.addQuestionReport(author, pathId, report, {
              status: isInReview ? inReviewSubmission : receivedSubmission,
              createdAt: yield* DateTime.now,
            })

            if (Option.isNone(added)) {
              return yield* new QuestionAlreadyReported()
            }

            const describe = yield* describeQuestionReports(publishedQuestionRevisions, [
              added.value,
            ])

            return describe(added.value)
          },
        ),
        receiveAppReport: Effect.fn('Submissions.SubmissionIntake.receiveAppReport')(
          function* (author, sent) {
            const added = yield* submissionRepository.addAppReport(author, sent, {
              status: receivedSubmission,
              createdAt: yield* DateTime.now,
            })

            if (Option.isSome(added)) {
              return { report: added.value, isNew: true }
            }

            const stored = yield* submissionRepository
              .findAppReport(author, sent.submissionId)
              .pipe(Effect.flatMap(Effect.fromOption), InfrastructureError.wrap('SubmissionIntake'))

            if (!SubmissionPolicy.isSameAppReport(stored, sent)) {
              return yield* new SubmissionIdReused()
            }

            return { report: stored, isNew: false }
          },
        ),
        receiveRecalledSet: Effect.fn('Submissions.SubmissionIntake.receiveRecalledSet')(
          function* (author, pathId, sent) {
            const added = yield* submissionRepository.addRecalledQuestionSet(author, pathId, sent, {
              status: receivedSubmission,
              createdAt: yield* DateTime.now,
            })

            const set = Option.isSome(added)
              ? added.value
              : yield* submissionRepository
                  .findRecalledQuestionSet(author, sent.submissionId)
                  .pipe(
                    Effect.flatMap(Effect.fromOption),
                    InfrastructureError.wrap('SubmissionIntake'),
                  )

            if (
              Option.isNone(added) &&
              (set.qualificationPathId !== pathId || !SubmissionPolicy.isSameRecalledSet(set, sent))
            ) {
              return yield* new SubmissionIdReused()
            }

            const reported = yield* describeRecalledSet(examCalendar, set)

            return { reported, isNew: Option.isSome(added) }
          },
        ),
      })
    }),
  )
}
