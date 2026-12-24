import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { PreparationAccess } from '~backend/modules/preparation/public.js'
import { ExamCalendar } from '~backend/modules/qualifications/public.js'
import { ReportedRecalledSetsService } from '~backend/modules/submissions/application/ReportedRecalledQuestionSetsService.js'
import { SubmissionReceiptService } from '~backend/modules/submissions/application/SubmissionReceiptService.js'
import { RecalledQuestionSetContextInvalid } from '~backend/modules/submissions/domain/Errors.js'
import type { NewRecalledQuestionSet } from '~backend/modules/submissions/domain/RecalledQuestionSetModel.js'
import { WorkItemIntakeService } from '~backend/modules/work-items/application/IntakeService.js'

export const submitRecalledQuestionSet = Effect.fn(
  'SubmissionProcessing.submitRecalledQuestionSet',
)(function* (userId: UserId, pathId: QualificationPathId, recalledSet: NewRecalledQuestionSet) {
  const examCalendar = yield* ExamCalendar
  const reportedRecalledSetsService = yield* ReportedRecalledSetsService
  const submissionReceiptService = yield* SubmissionReceiptService
  const transaction = yield* Transaction
  const workItemIntakeService = yield* WorkItemIntakeService

  yield* PreparationAccess.use(access => access.require(userId, pathId))
  const { examSessionId, districtChamberId } = recalledSet.context

  const isChamberOnPath = yield* Option.match(districtChamberId, {
    onNone: () => Effect.succeed(true),
    onSome: id => examCalendar.isDistrictChamberOnPath(pathId, id),
  })

  if (!isChamberOnPath || !(yield* examCalendar.isSessionOnPath(pathId, examSessionId))) {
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
