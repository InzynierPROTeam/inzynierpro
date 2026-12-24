import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { QuestionContentRevisionReader } from '~backend/modules/learning-content/application/QuestionContentRevisionReader.js'
import { PreparationAccess } from '~backend/modules/preparation/public.js'
import { ReportedQuestionsService } from '~backend/modules/submissions/application/ReportedQuestionsService.js'
import { SubmissionReceiptService } from '~backend/modules/submissions/application/SubmissionReceiptService.js'
import {
  QuestionReportCommentRequired,
  QuestionReportTargetNotFound,
} from '~backend/modules/submissions/domain/Errors.js'
import type { NewQuestionReport } from '~backend/modules/submissions/domain/QuestionReportModel.js'
import {
  examPartOfTarget,
  lacksRequiredComment,
} from '~backend/modules/submissions/domain/QuestionReportRules.js'
import { WorkItemIntakeService } from '~backend/modules/work-items/application/IntakeService.js'

export const reportQuestion = Effect.fn('SubmissionProcessing.reportQuestion')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  report: NewQuestionReport,
) {
  const questionContentRevisionReader = yield* QuestionContentRevisionReader
  const reportedQuestionsService = yield* ReportedQuestionsService
  const submissionReceiptService = yield* SubmissionReceiptService
  const transaction = yield* Transaction
  const workItemIntakeService = yield* WorkItemIntakeService

  if (lacksRequiredComment(report)) {
    return yield* new QuestionReportCommentRequired()
  }

  yield* PreparationAccess.use(access =>
    access.require(userId, pathId, { part: examPartOfTarget(report.target) }),
  )

  if (!(yield* questionContentRevisionReader.isPublishedOnPath(pathId, report.target))) {
    return yield* new QuestionReportTargetNotFound()
  }

  return yield* transaction.run(
    Effect.gen(function* () {
      const added = yield* submissionReceiptService.receiveQuestionReport(userId, pathId, report)

      const reviewing = yield* workItemIntakeService.attach(userId, {
        type: 'question_report',
        report: added,
      })

      if (reviewing) {
        yield* submissionReceiptService.markInReview(added)
      }

      const withQuestionText = yield* reportedQuestionsService.questionTextLookup([added])

      return withQuestionText(reviewing ? { ...added, status: 'in_review' } : added)
    }),
  )
})
