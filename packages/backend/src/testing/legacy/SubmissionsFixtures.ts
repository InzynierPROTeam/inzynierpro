import { QuestionReportId } from '@inzpro/domain/modules/submissions/question-report'
import {
  EditorReply,
  questionReportSubmission,
  type SubmissionStatus,
} from '@inzpro/domain/modules/submissions/submission'
import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { SubmissionOutcomes } from '~backend/modules/submissions/public.js'
import { engineersGeneralChamber } from '~backend/testing/legacy/QualificationProcessFixtures.js'
import { runFixture } from '~backend/testing/legacy/RunFixture.js'
import { addExamSession } from '~backend/testing/QualificationFixtures.js'

export const changeFixtureQuestionReportStatus = (
  id: string,
  status: SubmissionStatus,
  editorReply: string | null = null,
) =>
  runFixture(
    Effect.gen(function* () {
      const transaction = yield* Transaction
      const submissionOutcomes = yield* SubmissionOutcomes

      yield* transaction.run(
        submissionOutcomes.apply([
          {
            submission: { type: questionReportSubmission, id: QuestionReportId.make(id) },
            status,
            editorReply: Option.map(Option.fromNullOr(editorReply), reply =>
              EditorReply.make(reply),
            ),
          },
        ]),
      )
    }),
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
        addExamSession({
          generalChamberId: engineersGeneralChamber,
          name: 'Test-only feedback session',
          writtenAt: DateTime.makeUnsafe(writtenAt),
          oralPlanningAt: DateTime.makeUnsafe(oralPlanningAt),
          selectionClosesAt: DateTime.makeUnsafe(selectionClosesAt),
          isConfirmed: true,
        }),
      ),
    ),
  )
