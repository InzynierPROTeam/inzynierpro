import type { UserId } from '@inzpro/domain/modules/identity/user'
import { examPartValues, includesExamPart } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Array as Arr, Effect } from 'effect'
import { PreparationAccess } from '~backend/modules/preparation/public.js'

import { examFeedbackLookup } from './ExamFeedbackLookupQuery.js'
import { SubmissionsReader } from './SubmissionsReader.js'

export const getExamFeedback = Effect.fn('Submissions.getExamFeedback')(function* (
  userId: UserId,
  pathId: QualificationPathId,
) {
  const assignment = yield* PreparationAccess.use(access => access.require(userId, pathId))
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
