import {
  knowledgeCheckRevision,
  oralQuestionRevision,
  writtenQuestionRevision,
} from '@inzpro/domain/modules/learning-content/question-content-revision'
import {
  appReportSubmission,
  questionReportSubmission,
  recalledQuestionSetSubmission,
} from '@inzpro/domain/modules/submissions/submission'
import { Array as Arr, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import {
  appReports,
  questionReports,
  recalledQuestionSets,
} from '~backend/database/tables/submissions.js'
import { SubmissionsRepository } from '~backend/modules/submissions/application/SubmissionsRepository.js'
import type { AppReport } from '~backend/modules/submissions/domain/AppReportModel.js'
import type { QuestionReport } from '~backend/modules/submissions/domain/QuestionReportModel.js'
import type { RecalledQuestionSet } from '~backend/modules/submissions/domain/RecalledQuestionSetModel.js'
import type { SubmissionReference } from '~backend/modules/submissions/domain/SubmissionModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { makeAppReportStatements } from './AppReportStatements.js'
import { makeExamFeedbackStatements, toExamFeedback } from './ExamFeedbackStatements.js'
import { makeQuestionReportStatements } from './QuestionReportStatements.js'
import { makeRecalledQuestionSetStatements } from './RecalledQuestionSetStatements.js'
import { makeSubmissionStatements } from './SubmissionsStatements.js'

export const layer = Layer.effect(
  SubmissionsRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const questionReportStatements = makeQuestionReportStatements(sql)
    const recalledSetStatements = makeRecalledQuestionSetStatements(sql)
    const appReportStatements = makeAppReportStatements(sql)
    const examFeedbackStatements = makeExamFeedbackStatements(sql)

    const submissionStatements = {
      [questionReportSubmission]: makeSubmissionStatements(sql, questionReports),
      [recalledQuestionSetSubmission]: makeSubmissionStatements(sql, recalledQuestionSets),
      [appReportSubmission]: makeSubmissionStatements(sql, appReports),
    } satisfies Record<SubmissionReference['type'], ReturnType<typeof makeSubmissionStatements>>

    return SubmissionsRepository.of({
      addQuestionReport: Effect.fn('SubmissionsRepository.addQuestionReport')(function* (
        userId,
        pathId,
        report,
        { status, createdAt },
      ) {
        const { target } = report

        const inserted = yield* questionReportStatements.add({
          userId: Option.some(userId),
          qualificationPathId: pathId,
          questionRevisionId:
            target.kind === writtenQuestionRevision
              ? Option.some(target.revisionId)
              : Option.none(),
          oralRevisionId:
            target.kind === oralQuestionRevision ? Option.some(target.revisionId) : Option.none(),
          knowledgeCheckRevisionId:
            target.kind === knowledgeCheckRevision ? Option.some(target.revisionId) : Option.none(),
          kind: report.kind,
          comment: report.comment,
          location: report.location,
          locationId: report.locationId,
          clientVersion: report.clientVersion,
          status,
          createdAt,
        })

        return Option.map(inserted, ({ id }): QuestionReport => ({
          id,
          qualificationPathId: pathId,
          target: report.target,
          kind: report.kind,
          comment: report.comment,
          location: report.location,
          status,
          editorReply: Option.none(),
          createdAt,
        }))
      }, InfrastructureError.wrap('SubmissionsRepository')),
      addRecalledQuestionSet: Effect.fn('SubmissionsRepository.addRecalledQuestionSet')(function* (
        userId,
        pathId,
        { context, items },
        { status, createdAt },
      ) {
        const { id } = yield* recalledSetStatements.add({
          userId: Option.some(userId),
          qualificationPathId: pathId,
          ...context,
          status,
          createdAt,
        })

        const rows = items.map((item, index) => ({
          recalledQuestionSetId: id,
          position: index + 1,
          ...item,
          createdAt,
        }))

        if (Arr.isReadonlyArrayNonEmpty(rows)) {
          yield* recalledSetStatements.addQuestions(rows)
        }

        const added: RecalledQuestionSet = {
          id,
          qualificationPathId: pathId,
          context,
          items,
          status,
          editorReply: Option.none(),
          createdAt,
        }

        return added
      }, InfrastructureError.wrap('SubmissionsRepository')),
      addAppReport: Effect.fn('SubmissionsRepository.addAppReport')(function* (
        userId,
        report,
        { status, createdAt },
      ) {
        const { id } = yield* appReportStatements.add({
          userId: Option.some(userId),
          ...report,
          status,
          createdAt,
        })

        const added: AppReport = {
          id,
          category: report.category,
          text: report.text,
          pageUrl: report.pageUrl,
          status,
          editorReply: Option.none(),
          createdAt,
        }

        return added
      }, InfrastructureError.wrap('SubmissionsRepository')),
      saveExamFeedbackAnswers: Effect.fn('SubmissionsRepository.saveExamFeedbackAnswers')(
        function* (userId, pathId, examSessionId, examPart, answers, progress) {
          const saved = yield* examFeedbackStatements.saveAnswers({
            userId,
            qualificationPathId: pathId,
            examSessionId,
            examPart,
            ...answers,
            ...progress,
          })

          return toExamFeedback(saved)
        },
        InfrastructureError.wrap('SubmissionsRepository'),
      ),
      dismissExamFeedback: Effect.fn('SubmissionsRepository.dismissExamFeedback')(function* (
        userId,
        pathId,
        examSessionId,
        examPart,
        dismissedAt,
      ) {
        const dismissed = yield* examFeedbackStatements.dismiss({
          userId,
          qualificationPathId: pathId,
          examSessionId,
          examPart,
          dismissedAt: Option.some(dismissedAt),
        })

        return toExamFeedback(dismissed)
      }, InfrastructureError.wrap('SubmissionsRepository')),
      lock: Effect.fn('SubmissionsRepository.lock')(function* (submission) {
        return yield* submissionStatements[submission.type].lock(submission.id)
      }, InfrastructureError.wrap('SubmissionsRepository')),
      changeStatus: Effect.fn('SubmissionsRepository.changeStatus')(function* (
        submission,
        status,
        editorReply,
      ) {
        yield* submissionStatements[submission.type].changeStatus({
          id: submission.id,
          status,
          editorReply,
        })
      }, InfrastructureError.wrap('SubmissionsRepository')),
      deleteExamFeedback: Effect.fn('SubmissionsRepository.deleteExamFeedback')(function* (userId) {
        yield* examFeedbackStatements.deleteByUser(userId)
      }, InfrastructureError.wrap('SubmissionsRepository')),
      anonymizeAuthor: Effect.fn('SubmissionsRepository.anonymizeAuthor')(function* (userId) {
        for (const statements of Object.values(submissionStatements)) {
          yield* statements.anonymizeAuthor(userId)
        }
      }, InfrastructureError.wrap('SubmissionsRepository')),
    })
  }),
)
