import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { receivedSubmission } from '@inzpro/domain/modules/submissions/submission'
import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~api/lib/transaction.js'
import { QuestionContentRevisionReader } from '~api/modules/learning-content/application/question-content-revision.reader.js'
import { requirePathAccess } from '~api/modules/preparation/application/path-access.policy.js'
import {
  QuestionAlreadyReported,
  QuestionReportCommentRequired,
  QuestionReportTargetNotFound,
} from '~api/modules/submissions/domain/errors.js'
import type { NewQuestionReport } from '~api/modules/submissions/domain/question-report.model.js'
import {
  examPartOfTarget,
  lacksRequiredComment,
} from '~api/modules/submissions/domain/question-report.rules.js'

import { questionTextLookup } from './reported-questions.service.js'
import { SubmissionIntake } from './submission-intake.service.js'
import { SubmissionsRepository } from './submissions.repository.js'

export const reportQuestion = Effect.fn('Submissions.reportQuestion')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  report: NewQuestionReport,
) {
  if (lacksRequiredComment(report)) {
    return yield* new QuestionReportCommentRequired()
  }

  yield* requirePathAccess(userId, pathId, { part: examPartOfTarget(report.target) })
  const questionContentRevisionReader = yield* QuestionContentRevisionReader
  const submissionsRepository = yield* SubmissionsRepository

  if (!(yield* questionContentRevisionReader.isPublishedOnPath(pathId, report.target))) {
    return yield* new QuestionReportTargetNotFound()
  }

  const transaction = yield* Transaction

  return yield* transaction.run(
    Effect.gen(function* () {
      const added = yield* submissionsRepository.addQuestionReport(userId, pathId, report, {
        status: receivedSubmission,
        createdAt: yield* DateTime.now,
      })

      if (Option.isNone(added)) {
        return yield* new QuestionAlreadyReported()
      }

      const intake = yield* SubmissionIntake

      const reviewing = yield* intake.attach(userId, {
        type: 'question_report',
        report: added.value,
      })

      if (reviewing) {
        yield* submissionsRepository.changeStatus(
          { type: 'question_report', id: added.value.id },
          'in_review',
          Option.none(),
        )
      }

      const withQuestionText = yield* questionTextLookup([added.value])

      return withQuestionText(reviewing ? { ...added.value, status: 'in_review' } : added.value)
    }),
  )
})
