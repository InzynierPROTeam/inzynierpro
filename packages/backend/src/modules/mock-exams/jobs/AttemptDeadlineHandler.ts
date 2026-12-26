import { Effect } from 'effect'
import { jobSkipped } from '~backend/runtime/jobs/JobQueue.js'

import * as FinishAttemptAtDeadlineCommand from '../application/FinishAttemptAtDeadlineCommand.js'

export const handle = Effect.fn('MockExams.AttemptDeadlineHandler.handle')(function* (
  deadline: Parameters<typeof FinishAttemptAtDeadlineCommand.execute>[0],
) {
  const isFinished = yield* FinishAttemptAtDeadlineCommand.execute(deadline)

  return isFinished ? undefined : jobSkipped
})
