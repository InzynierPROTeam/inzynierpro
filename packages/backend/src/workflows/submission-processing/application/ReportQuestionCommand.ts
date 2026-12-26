import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Array as Arr, Effect, Option } from 'effect'
import { WorkIntake } from '~backend/modules/editorial-work/public.js'
import { UserLocks } from '~backend/modules/identity/public.js'
import {
  EditorialQuestions,
  PublishedQuestionRevisions,
} from '~backend/modules/learning-content/public.js'
import { PreparationAccess } from '~backend/modules/preparation/public.js'
import {
  examPartOfTarget,
  lacksRequiredComment,
  type NewQuestionReport,
  QuestionReportCommentRequired,
  QuestionReportTargetNotFound,
  SubmissionIntake,
} from '~backend/modules/submissions/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly report: NewQuestionReport
}

export const execute = Effect.fn('SubmissionProcessing.ReportQuestionCommand.execute')(function* ({
  userId,
  pathId,
  report,
}: Input) {
  const transaction = yield* Transaction
  const preparationAccess = yield* PreparationAccess
  const publishedQuestionRevisions = yield* PublishedQuestionRevisions
  const editorialQuestions = yield* EditorialQuestions
  const userLocks = yield* UserLocks
  const submissionIntake = yield* SubmissionIntake
  const workIntake = yield* WorkIntake

  if (lacksRequiredComment(report)) {
    return yield* new QuestionReportCommentRequired()
  }

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* userLocks.lockUser(userId)
      yield* preparationAccess.require(userId, pathId, { part: examPartOfTarget(report.target) })

      if (!(yield* publishedQuestionRevisions.isPublishedOnPath(pathId, report.target))) {
        return yield* new QuestionReportTargetNotFound()
      }

      const previews = yield* editorialQuestions.previews([report.target.revisionId], [])
      const question = Arr.head(previews)

      if (Option.isNone(question)) {
        return yield* new QuestionReportTargetNotFound()
      }

      const { questionId } = question.value

      const { isInReview } = yield* workIntake.lockQuestionIssue(questionId)

      const reported = yield* submissionIntake.receiveQuestionReport(
        userId,
        pathId,
        report,
        isInReview,
      )

      yield* workIntake.attachQuestionReport({
        authorId: userId,
        reportId: reported.report.id,
        reportKind: report.kind,
        questionType: report.target.kind,
        questionId,
        pathId,
      })

      return reported
    }),
  )
})
