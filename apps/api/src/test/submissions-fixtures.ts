import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { AppReportId } from '@inzpro/domain/modules/submissions/app-report'
import { QuestionReportId } from '@inzpro/domain/modules/submissions/question-report'
import {
  appReportSubmission,
  EditorReply,
  questionReportSubmission,
  type SubmissionStatus,
} from '@inzpro/domain/modules/submissions/submission'
import { Effect, Option, Schema } from 'effect'
import { Transaction } from '~api/lib/transaction.js'
import { ExamCalendarRepository } from '~api/modules/exam-calendar/application/exam-calendar.repository.js'
import { CalendarSession } from '~api/modules/exam-calendar/domain/exam-session.model.js'
import { changeSubmissionStatus } from '~api/modules/submissions/application/change-submission-status.command.js'
import { SubmissionsRepository } from '~api/modules/submissions/application/submissions.repository.js'
import type { SubmissionReference } from '~api/modules/submissions/domain/submission.model.js'
import { engineersGeneralChamber } from '~api/test/qualification-process-fixtures.js'
import { runFixture } from '~api/test/run-fixture.js'

export const changeFixtureQuestionReportStatus = (
  id: string,
  status: SubmissionStatus,
  editorReply: string | null = null,
) =>
  runFixture(
    changeSubmissionStatus(
      { type: questionReportSubmission, id: QuestionReportId.make(id) },
      status,
      Option.map(Option.fromNullOr(editorReply), reply => EditorReply.make(reply)),
    ),
  )

export const changeFixtureAppReportStatus = (id: string, status: SubmissionStatus) =>
  runFixture(
    changeSubmissionStatus(
      { type: appReportSubmission, id: AppReportId.make(id) },
      status,
      Option.none(),
    ),
  )

export const submissionAuthor = (submission: SubmissionReference) =>
  runFixture(
    Transaction.use(transaction =>
      transaction.run(
        SubmissionsRepository.use(submissionsRepository => submissionsRepository.lock(submission)),
      ),
    ).pipe(Effect.map(Option.map(locked => locked.authorId))),
  )

type ExamFeedbackSessionFixture = {
  readonly writtenAt: string
  readonly oralPlanningAt: string
  readonly selectionClosesAt: string
}

export const createExamFeedbackSessionFixture = ({
  writtenAt,
  oralPlanningAt,
  selectionClosesAt,
}: ExamFeedbackSessionFixture) =>
  runFixture(
    Transaction.use(transaction =>
      transaction.run(
        Effect.gen(function* () {
          const examCalendarRepository = yield* ExamCalendarRepository

          const session = yield* Schema.decodeEffect(CalendarSession)({
            id: crypto.randomUUID(),
            generalChamberId: engineersGeneralChamber,
            name: 'Test-only feedback session',
            writtenAt,
            oralPlanningAt,
            selectionClosesAt,
            isConfirmed: true,
          })

          yield* examCalendarRepository.create(session)

          return ExamSessionId.make(session.id)
        }),
      ),
    ),
  )
