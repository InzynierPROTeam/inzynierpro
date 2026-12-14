import type { Uuid } from '@inzpro/domain/common/id'
import { OralKnowledgeCheckRevisionId } from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import {
  knowledgeCheckRevision,
  oralQuestionRevision,
  writtenQuestionRevision,
} from '@inzpro/domain/modules/learning-content/question-content-revision'
import { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import {
  appReportSubmission,
  questionReportSubmission,
  recalledQuestionSetSubmission,
} from '@inzpro/domain/modules/submissions/submission'
import { Array as Arr, Effect, Layer, Match, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import type { QuestionContentRevision } from '~api/modules/learning-content/domain/question-content-revision.model.js'
import { toSubmissionsReadError } from '~api/modules/submissions/application/errors.js'
import { SubmissionsReader } from '~api/modules/submissions/application/submissions.reader.js'
import type { QuestionReport } from '~api/modules/submissions/domain/question-report.model.js'
import type {
  RecalledQuestion,
  RecalledQuestionSet,
} from '~api/modules/submissions/domain/recalled-question-set.model.js'
import type { Submission } from '~api/modules/submissions/domain/submission.model.js'

import { appReportRecord, makeAppReportStatements } from './app-report.statements.postgres.js'
import { makeExamFeedbackStatements, toExamFeedback } from './exam-feedback.statements.postgres.js'
import {
  makeQuestionReportStatements,
  questionReportRecord,
} from './question-report.statements.postgres.js'
import {
  makeRecalledQuestionSetStatements,
  recalledQuestionRecord,
  recalledQuestionSetRecord,
} from './recalled-question-set.statements.postgres.js'
import { makeSubmissionPageStatements } from './submissions.statements.postgres.js'

type QuestionReportRecord = typeof questionReportRecord.Result.Type

const targetOf = ({ targetKind, targetRevisionId }: QuestionReportRecord) =>
  Match.value(targetKind).pipe(
    Match.when(writtenQuestionRevision, (): QuestionContentRevision => ({
      kind: writtenQuestionRevision,
      revisionId: QuestionRevisionId.make(targetRevisionId),
    })),
    Match.when(oralQuestionRevision, (): QuestionContentRevision => ({
      kind: oralQuestionRevision,
      revisionId: OralRevisionId.make(targetRevisionId),
    })),
    Match.when(knowledgeCheckRevision, (): QuestionContentRevision => ({
      kind: knowledgeCheckRevision,
      revisionId: OralKnowledgeCheckRevisionId.make(targetRevisionId),
    })),
    Match.exhaustive,
  )

const toQuestionReport = (record: QuestionReportRecord): QuestionReport => ({
  id: record.id,
  qualificationPathId: record.qualificationPathId,
  target: targetOf(record),
  kind: record.kind,
  comment: record.comment,
  location: record.location,
  status: record.status,
  editorReply: record.editorReply,
  createdAt: record.createdAt,
})

const toRecalledQuestionSet = (
  {
    examSessionId,
    districtChamberId,
    examPart,
    examDate,
    ...record
  }: typeof recalledQuestionSetRecord.Result.Type,
  items: ReadonlyArray<typeof recalledQuestionRecord.Result.Type>,
): RecalledQuestionSet => ({
  ...record,
  context: { examSessionId, districtChamberId, examPart, examDate },
  items: items.map(({ text, wordingCertainty, note }): RecalledQuestion => ({
    text,
    wordingCertainty,
    note,
  })),
})

export const SubmissionsReaderLive = Layer.effect(
  SubmissionsReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const pageStatements = makeSubmissionPageStatements(sql)
    const questionReportStatements = makeQuestionReportStatements(sql)
    const recalledSetStatements = makeRecalledQuestionSetStatements(sql)
    const appReportStatements = makeAppReportStatements(sql)
    const examFeedbackStatements = makeExamFeedbackStatements(sql)

    const questionReports = Effect.fnUntraced(function* (ids: ReadonlyArray<Uuid>) {
      if (ids.length === 0) {
        return []
      }

      const records = yield* questionReportStatements.findByIds(ids)

      return records.map(toQuestionReport)
    })

    const recalledQuestionSets = Effect.fnUntraced(function* (ids: ReadonlyArray<Uuid>) {
      if (ids.length === 0) {
        return []
      }

      const [sets, items] = yield* Effect.all(
        [recalledSetStatements.findByIds(ids), recalledSetStatements.findQuestionsBySetIds(ids)],
        { concurrency: 'unbounded' },
      )

      const itemsBySet = Arr.groupBy(items, item => item.recalledQuestionSetId)

      return sets.map(set => toRecalledQuestionSet(set, itemsBySet[set.id] ?? []))
    })

    const appReports = (ids: ReadonlyArray<Uuid>) =>
      ids.length === 0
        ? Effect.succeed<ReadonlyArray<typeof appReportRecord.Result.Type>>([])
        : appReportStatements.findByIds(ids)

    return SubmissionsReader.of({
      mySubmissions: Effect.fn('SubmissionsReader.mySubmissions')(function* (userId, request) {
        const page = yield* pageStatements.paginate({ userId }, request)

        const idsOfType = (type: (typeof page.data)[number]['type']) =>
          page.data.flatMap(row => (row.type === type ? [row.id] : []))

        const [reports, sets, apps] = yield* Effect.all(
          [
            questionReports(idsOfType(questionReportSubmission)),
            recalledQuestionSets(idsOfType(recalledQuestionSetSubmission)),
            appReports(idsOfType(appReportSubmission)),
          ],
          { concurrency: 'unbounded' },
        )

        const submissionById = new Map<string, Submission>([
          ...reports.map(
            report => [report.id, { type: questionReportSubmission, report }] as const,
          ),
          ...sets.map(set => [set.id, { type: recalledQuestionSetSubmission, set }] as const),
          ...apps.map(report => [report.id, { type: appReportSubmission, report }] as const),
        ])

        return {
          ...page,
          data: page.data.flatMap(row =>
            Option.toArray(Option.fromUndefinedOr(submissionById.get(row.id))),
          ),
        }
      }, toSubmissionsReadError),
      examFeedback: Effect.fn('SubmissionsReader.examFeedback')(function* (
        userId,
        pathId,
        examSessionId,
      ) {
        const records = yield* examFeedbackStatements.find({ userId, pathId, examSessionId })

        return records.map(toExamFeedback)
      }, toSubmissionsReadError),
    })
  }),
)
