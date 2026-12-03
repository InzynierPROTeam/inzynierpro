import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import {
  ProcessStageDateId,
  ProcessStageId,
} from '@inzpro/domain/modules/qualification-process/process-stage'
import { AppReportId } from '@inzpro/domain/modules/submissions/app-report'
import { QuestionReportId } from '@inzpro/domain/modules/submissions/question-report'
import {
  appReportSubmission,
  EditorReply,
  questionReportSubmission,
  type SubmissionStatus,
} from '@inzpro/domain/modules/submissions/submission'
import { DateTime, Effect, Option, Schema } from 'effect'
import { Transaction } from '~api/lib/transaction.js'
import { ExamCalendarRepository } from '~api/modules/exam-calendar/application/exam-calendar.repository.js'
import { CalendarSession } from '~api/modules/exam-calendar/domain/exam-session.model.js'
import { ProcessScheduleRepository } from '~api/modules/qualification-process/application/process-schedule.repository.js'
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

const engineersOralExamStage = ProcessStageId.make('56000000-0000-4000-8000-000000000106')

type ExamFeedbackSessionFixture = {
  readonly writtenAt: string
  readonly oralWindow?: { readonly startsAt: string; readonly endsAt: string }
}

export const createExamFeedbackSessionFixture = ({
  writtenAt,
  oralWindow,
}: ExamFeedbackSessionFixture) =>
  runFixture(
    Transaction.use(transaction =>
      transaction.run(
        Effect.gen(function* () {
          const examCalendarRepository = yield* ExamCalendarRepository
          const processScheduleRepository = yield* ProcessScheduleRepository

          const session = yield* Schema.decodeEffect(CalendarSession)({
            id: crypto.randomUUID(),
            generalChamberId: engineersGeneralChamber,
            name: 'Test-only feedback session',
            writtenAt,
            oralPlanningAt: writtenAt,
            selectionClosesAt: '2026-11-13T00:00:00.000Z',
            isConfirmed: true,
          })

          yield* examCalendarRepository.create(session)

          if (oralWindow !== undefined) {
            yield* processScheduleRepository.createStageDate({
              id: ProcessStageDateId.make(crypto.randomUUID()),
              stageId: engineersOralExamStage,
              examSessionId: session.id,
              districtChamberId: Option.none(),
              startsAt: DateTime.makeUnsafe(oralWindow.startsAt),
              endsAt: Option.some(DateTime.makeUnsafe(oralWindow.endsAt)),
              isConfirmed: true,
              sourceUrl: 'https://example.com/oral-window',
              checkedAt: DateTime.makeUnsafe('2026-11-01T12:00:00.000Z'),
            })
          }

          return ExamSessionId.make(session.id)
        }),
      ),
    ),
  )
