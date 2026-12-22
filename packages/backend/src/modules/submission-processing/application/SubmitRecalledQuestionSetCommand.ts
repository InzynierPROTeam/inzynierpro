import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { ExamCalendarReader } from '~backend/modules/exam-calendar/application/ExamCalendarReader.js'
import { requirePathAccess } from '~backend/modules/preparation/application/PathAccessPolicy.js'
import { ReportedRecalledSetsService } from '~backend/modules/submissions/application/ReportedRecalledQuestionSetsService.js'
import { SubmissionReceiptService } from '~backend/modules/submissions/application/SubmissionReceiptService.js'
import { RecalledQuestionSetContextInvalid } from '~backend/modules/submissions/domain/Errors.js'
import type { NewRecalledQuestionSet } from '~backend/modules/submissions/domain/RecalledQuestionSetModel.js'
import { WorkItemIntakeService } from '~backend/modules/work-items/application/IntakeService.js'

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
