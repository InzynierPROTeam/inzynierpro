import type { UserId } from '@inzpro/domain/modules/identity/user'
import { examPartValues, includesExamPart } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Array as Arr, DateTime, Effect } from 'effect'
import { PreparationAccess } from '~backend/modules/preparation/public.js'

import * as ExamFeedbackPolicy from '../domain/ExamFeedbackPolicy.js'
import { ExamFeedbackReader } from './ports/ExamFeedbackReader.js'

type Input = { readonly userId: UserId; readonly pathId: QualificationPathId }

export const execute = Effect.fn('Submissions.GetExamFeedbackQuery.execute')(function* ({
  userId,
  pathId,
}: Input) {
  const preparationAccess = yield* PreparationAccess
  const examFeedbackReader = yield* ExamFeedbackReader

  const assignment = yield* preparationAccess.require(userId, pathId)

  const records = yield* examFeedbackReader.find(userId, pathId, assignment.goal.examSessionId)

  const now = yield* DateTime.now

  return examPartValues
    .filter(part => includesExamPart(assignment.accessScope, part))
    .map(part =>
      ExamFeedbackPolicy.examFeedbackOf(
        assignment,
        part,
        Arr.findFirst(records, record => record.examPart === part),
        now,
      ),
    )
})
