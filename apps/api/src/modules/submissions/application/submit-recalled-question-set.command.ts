import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { receivedSubmission } from '@inzpro/domain/modules/submissions/submission'
import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~api/lib/transaction.js'
import { ExamCalendarReader } from '~api/modules/exam-calendar/application/exam-calendar.reader.js'
import { requirePathAccess } from '~api/modules/preparation/application/path-access.policy.js'
import { RecalledQuestionSetContextInvalid } from '~api/modules/submissions/domain/errors.js'
import type { NewRecalledQuestionSet } from '~api/modules/submissions/domain/recalled-question-set.model.js'

import { reportRecalledQuestionSet } from './reported-recalled-question-sets.service.js'
import { SubmissionIntake } from './submission-intake.service.js'
import { SubmissionsRepository } from './submissions.repository.js'

export const submitRecalledQuestionSet = Effect.fn('Submissions.submitRecalledQuestionSet')(
  function* (userId: UserId, pathId: QualificationPathId, recalledSet: NewRecalledQuestionSet) {
    yield* requirePathAccess(userId, pathId)
    const examCalendarReader = yield* ExamCalendarReader
    const submissionsRepository = yield* SubmissionsRepository
    const transaction = yield* Transaction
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

    const intake = yield* SubmissionIntake

    const added = yield* transaction.run(
      submissionsRepository
        .addRecalledQuestionSet(userId, pathId, recalledSet, {
          status: receivedSubmission,
          createdAt: yield* DateTime.now,
        })
        .pipe(Effect.tap(set => intake.attach(userId, { type: 'recalled_question_set', set }))),
    )

    return yield* reportRecalledQuestionSet(added)
  },
)
