import { QuestionReportId } from '@inzpro/domain/modules/submissions/question-report'
import { EditorReply, type SubmissionStatus } from '@inzpro/domain/modules/submissions/submission'
import { Option } from 'effect'
import { SubmissionsRepository } from '~api/modules/submissions/application/submissions.repository.js'
import { runFixture } from '~api/test/run-fixture.js'

export const changeFixtureQuestionReportStatus = (
  id: string,
  status: SubmissionStatus,
  editorReply: string | null = null,
) =>
  runFixture(
    SubmissionsRepository.use(submissionsRepository =>
      submissionsRepository.changeQuestionReportStatus(
        QuestionReportId.make(id),
        status,
        Option.map(Option.fromNullOr(editorReply), reply => EditorReply.make(reply)),
      ),
    ),
  )
