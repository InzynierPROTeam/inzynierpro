import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import { Transaction } from '~api/lib/transaction.js'
import { QuestionContentRevisionReader } from '~api/modules/learning-content/application/question-content-revision.reader.js'
import { requirePathAccess } from '~api/modules/preparation/application/path-access.policy.js'
import { ReportedQuestionsService } from '~api/modules/submissions/application/reported-questions.service.js'
import { SubmissionReceiptService } from '~api/modules/submissions/application/submission-receipt.service.js'
import {
  QuestionReportCommentRequired,
  QuestionReportTargetNotFound,
} from '~api/modules/submissions/domain/errors.js'
import type { NewQuestionReport } from '~api/modules/submissions/domain/question-report.model.js'
import {
  examPartOfTarget,
  lacksRequiredComment,
} from '~api/modules/submissions/domain/question-report.rules.js'
import { WorkItemIntakeService } from '~api/modules/work-items/application/intake.service.js'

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

  yield* requirePathAccess(userId, pathId, { part: examPartOfTarget(report.target) })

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
