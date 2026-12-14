import type { UserId } from '@inzpro/domain/modules/identity/user'
import { examPartValues, includesExamPart } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Array as Arr, Effect } from 'effect'
import { requirePathAccess } from '~api/modules/preparation/application/path-access.policy.js'

import { examFeedbackLookup } from './exam-feedback-lookup.query.js'
import { SubmissionsReader } from './submissions.reader.js'

export const getExamFeedback = Effect.fn('Submissions.getExamFeedback')(function* (
  userId: UserId,
  pathId: QualificationPathId,
) {
  const assignment = yield* requirePathAccess(userId, pathId)
  const submissionsReader = yield* SubmissionsReader

  const records = yield* submissionsReader.examFeedback(
    userId,
    pathId,
    assignment.goal.examSessionId,
  )

  const feedbackOf = yield* examFeedbackLookup(assignment)

  return examPartValues
    .filter(part => includesExamPart(assignment.accessScope, part))
    .map(part =>
      feedbackOf(
        part,
        Arr.findFirst(records, record => record.examPart === part),
      ),
    )
})
