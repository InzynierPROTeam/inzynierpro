import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { Transaction } from '~api/lib/transaction.js'
import { ExamCalendarReader } from '~api/modules/exam-calendar/application/exam-calendar.reader.js'
import { requirePathAccess } from '~api/modules/preparation/application/path-access.policy.js'
import { ReportedRecalledSetsService } from '~api/modules/submissions/application/reported-recalled-question-sets.service.js'
import { SubmissionReceiptService } from '~api/modules/submissions/application/submission-receipt.service.js'
import { RecalledQuestionSetContextInvalid } from '~api/modules/submissions/domain/errors.js'
import type { NewRecalledQuestionSet } from '~api/modules/submissions/domain/recalled-question-set.model.js'
import { WorkItemIntakeService } from '~api/modules/work-items/application/intake.service.js'

export const submitRecalledQuestionSet = Effect.fn(
  'SubmissionProcessing.submitRecalledQuestionSet',
)(function* (userId: UserId, pathId: QualificationPathId, recalledSet: NewRecalledQuestionSet) {
  const examCalendarReader = yield* ExamCalendarReader
  const reportedRecalledSetsService = yield* ReportedRecalledSetsService
  const submissionReceiptService = yield* SubmissionReceiptService
  const transaction = yield* Transaction
  const workItemIntakeService = yield* WorkItemIntakeService

  yield* requirePathAccess(userId, pathId)
  const { examSessionId, districtChamberId } = recalledSet.context

  const isChamberOnPath = yield* Option.match(districtChamberId, {
    onNone: () => Effect.succeed(true),
    onSome: id => examCalendarReader.isDistrictChamberEligible(pathId, id),
  })

  if (
    !isChamberOnPath ||
    !(yield* examCalendarReader.isPublishedPathSession(pathId, examSessionId))
  ) {
    return yield* new RecalledQuestionSetContextInvalid()
  }

  const added = yield* transaction.run(
    submissionReceiptService
      .receiveRecalledSet(userId, pathId, recalledSet)
      .pipe(
        Effect.tap(set =>
          workItemIntakeService.attach(userId, { type: 'recalled_question_set', set }),
        ),
      ),
  )

  return yield* reportedRecalledSetsService.reportRecalledQuestionSet(added)
})
