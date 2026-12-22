import { AppReportId } from '@inzpro/domain/modules/submissions/app-report'
import { QuestionReportId } from '@inzpro/domain/modules/submissions/question-report'
import {
  appReportSubmission,
  EditorReply,
  questionReportSubmission,
  type SubmissionStatus,
} from '@inzpro/domain/modules/submissions/submission'
import { Effect, Option, Schema } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { ExamCalendarRepository } from '~backend/modules/exam-calendar/application/ExamCalendarRepository.js'
import { NewCalendarSession } from '~backend/modules/exam-calendar/domain/ExamSessionModel.js'
import { changeSubmissionStatus } from '~backend/modules/submissions/application/ChangeSubmissionStatusCommand.js'
import { SubmissionsRepository } from '~backend/modules/submissions/application/SubmissionsRepository.js'
import type { SubmissionReference } from '~backend/modules/submissions/domain/SubmissionModel.js'
import { engineersGeneralChamber } from '~backend/testing/legacy/QualificationProcessFixtures.js'
import { runFixture } from '~backend/testing/legacy/RunFixture.js'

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

          const session = yield* Schema.decodeEffect(NewCalendarSession)({
            generalChamberId: engineersGeneralChamber,
            name: 'Test-only feedback session',
            writtenAt,
            oralPlanningAt,
            selectionClosesAt,
            isConfirmed: true,
          })

          return yield* examCalendarRepository.create(session)
        }),
      ),
    ),
  )
