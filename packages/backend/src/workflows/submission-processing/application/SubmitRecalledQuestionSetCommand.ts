import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { WorkIntake } from '~backend/modules/editorial-work/public.js'
import { UserLocks } from '~backend/modules/identity/public.js'
import { PreparationAccess } from '~backend/modules/preparation/public.js'
import { ExamCalendar } from '~backend/modules/qualifications/public.js'
import {
  type NewRecalledQuestionSet,
  RecalledQuestionSetContextInvalid,
  SubmissionIntake,
} from '~backend/modules/submissions/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly set: NewRecalledQuestionSet
}

export const execute = Effect.fn('SubmissionProcessing.SubmitRecalledQuestionSetCommand.execute')(
  function* ({ userId, pathId, set }: Input) {
    const transaction = yield* Transaction
    const preparationAccess = yield* PreparationAccess
    const examCalendar = yield* ExamCalendar
    const userLocks = yield* UserLocks
    const submissionIntake = yield* SubmissionIntake
    const workIntake = yield* WorkIntake

    return yield* transaction.run(
      Effect.gen(function* () {
        yield* userLocks.lockUser(userId)
        yield* preparationAccess.require(userId, pathId)

        const { examSessionId, districtChamberId } = set.context

        const isChamberOnPath = yield* Option.match(districtChamberId, {
          onNone: () => Effect.succeed(true),
          onSome: id => examCalendar.isDistrictChamberOnPath(pathId, id),
        })

        if (!isChamberOnPath || !(yield* examCalendar.isSessionOnPath(pathId, examSessionId))) {
          return yield* new RecalledQuestionSetContextInvalid()
        }

        const received = yield* submissionIntake.receiveRecalledSet(userId, pathId, set)

        if (received.isNew) {
          yield* workIntake.openRecalledQuestions(userId, received.reported.set.id, pathId)
        }

        return received.reported
      }),
    )
  },
)
