import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { receivedSubmission } from '@inzpro/domain/modules/submissions/submission'
import { Context, DateTime, Effect, Option, Layer } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { AppReport, NewAppReport } from '../domain/AppReportModel.js'
import { QuestionAlreadyReported } from '../domain/Errors.js'
import type { NewQuestionReport, QuestionReport } from '../domain/QuestionReportModel.js'
import type {
  NewRecalledQuestionSet,
  RecalledQuestionSet,
} from '../domain/RecalledQuestionSetModel.js'
import type { SubmissionReceipt } from '../domain/SubmissionModel.js'
import { SubmissionsRepository } from './SubmissionsRepository.js'

export class SubmissionReceiptService extends Context.Service<
  SubmissionReceiptService,
  {
    readonly receiveAppReport: (
      author: UserId,
      report: NewAppReport,
    ) => Effect.Effect<AppReport, InfrastructureError>
    readonly receiveQuestionReport: (
      author: UserId,
      path: QualificationPathId,
      report: NewQuestionReport,
    ) => Effect.Effect<QuestionReport, InfrastructureError | QuestionAlreadyReported>
    readonly receiveRecalledSet: (
      author: UserId,
      path: QualificationPathId,
      set: NewRecalledQuestionSet,
    ) => Effect.Effect<RecalledQuestionSet, InfrastructureError>
    readonly markInReview: (report: QuestionReport) => Effect.Effect<void, InfrastructureError>
  }
>()('api/modules/submissions/SubmissionReceiptService') {
  static readonly layer = Layer.effect(
    SubmissionReceiptService,
    Effect.gen(function* () {
      const submissionsRepository = yield* SubmissionsRepository

      const receipt = DateTime.now.pipe(
        Effect.map((createdAt): SubmissionReceipt => ({ status: receivedSubmission, createdAt })),
      )

      return SubmissionReceiptService.of({
        receiveAppReport: Effect.fn('SubmissionReceiptService.receiveAppReport')(
          function* (author, report) {
            return yield* submissionsRepository.addAppReport(author, report, yield* receipt)
          },
        ),
        receiveQuestionReport: Effect.fn('SubmissionReceiptService.receiveQuestionReport')(
          function* (author, path, report) {
            const added = yield* submissionsRepository.addQuestionReport(
              author,
              path,
              report,
              yield* receipt,
            )

            if (Option.isNone(added)) {
              return yield* new QuestionAlreadyReported()
            }

            return added.value
          },
        ),
        receiveRecalledSet: Effect.fn('SubmissionReceiptService.receiveRecalledSet')(
          function* (author, path, set) {
            return yield* submissionsRepository.addRecalledQuestionSet(
              author,
              path,
              set,
              yield* receipt,
            )
          },
        ),
        markInReview: Effect.fn('SubmissionReceiptService.markInReview')(report =>
          submissionsRepository.changeStatus(
            { type: 'question_report', id: report.id },
            'in_review',
            Option.none(),
          ),
        ),
      })
    }),
  )
}
