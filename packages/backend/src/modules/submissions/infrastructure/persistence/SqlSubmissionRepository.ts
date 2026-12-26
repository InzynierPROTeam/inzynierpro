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
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { SubmissionRepository } from '../../application/ports/SubmissionRepository.js'
import { submissionKindsInLockOrder } from '../../domain/Submission.js'
import {
  makeSubmissionRecordStatements,
  toAppReport,
  toRecalledQuestionSet,
} from './SubmissionRecordStatements.js'
import { makeSubmissionWriteStatements } from './SubmissionWriteStatements.js'

export const layer = Layer.effect(
  SubmissionRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeSubmissionWriteStatements(sql)
    const records = makeSubmissionRecordStatements(sql)

    const tables = {
      [questionReportSubmission]: {
        lock: statements.lockQuestionReport,
        lockByAuthor: statements.lockQuestionReportsByAuthor,
      },
      [recalledQuestionSetSubmission]: {
        lock: statements.lockRecalledSet,
        lockByAuthor: statements.lockRecalledSetsByAuthor,
        changeStatus: statements.changeRecalledSetStatus,
      },
      [appReportSubmission]: {
        lock: statements.lockAppReport,
        lockByAuthor: statements.lockAppReportsByAuthorOrPath,
        changeStatus: statements.changeAppReportStatus,
      },
    }

    return SubmissionRepository.of({
      addQuestionReport: Effect.fn('Submissions.SqlSubmissionRepository.addQuestionReport')(
        function* (userId, pathId, report, { status, createdAt }) {
          const { target } = report

          const inserted = yield* statements.addQuestionReport({
            userId: Option.some(userId),
            qualificationPathId: pathId,
            questionRevisionId:
              target.kind === writtenQuestionRevision
                ? Option.some(target.revisionId)
                : Option.none(),
            oralRevisionId:
              target.kind === oralQuestionRevision ? Option.some(target.revisionId) : Option.none(),
            knowledgeCheckRevisionId:
              target.kind === knowledgeCheckRevision
                ? Option.some(target.revisionId)
                : Option.none(),
            kind: report.kind,
            comment: report.comment,
            location: report.location,
            locationId: report.locationId,
            clientVersion: report.clientVersion,
            status,
            createdAt,
          })

          return Option.map(inserted, ({ id }) => ({
            id,
            qualificationPathId: pathId,
            target,
            kind: report.kind,
            comment: report.comment,
            location: report.location,
            status,
            editorReply: Option.none(),
            createdAt,
          }))
        },
        InfrastructureError.wrap('SubmissionRepository'),
      ),
      addAppReport: Effect.fn('Submissions.SqlSubmissionRepository.addAppReport')(function* (
        userId,
        report,
        { status, createdAt },
      ) {
        const inserted = yield* statements.addAppReport({
          userId: Option.some(userId),
          ...report,
          status,
          createdAt,
        })

        return Option.map(inserted, ({ id }) => ({
          id,
          category: report.category,
          text: report.text,
          pageUrl: report.pageUrl,
          status,
          editorReply: Option.none(),
          createdAt,
        }))
      }, InfrastructureError.wrap('SubmissionRepository')),
      findAppReport: Effect.fn('Submissions.SqlSubmissionRepository.findAppReport')(function* (
        userId,
        submissionId,
      ) {
        const found = yield* records.findAppReportBySubmission({ userId, submissionId })

        return Option.map(found, toAppReport)
      }, InfrastructureError.wrap('SubmissionRepository')),
      addRecalledQuestionSet: Effect.fn(
        'Submissions.SqlSubmissionRepository.addRecalledQuestionSet',
      )(function* (userId, pathId, { submissionId, context, items }, { status, createdAt }) {
        const inserted = yield* statements.addRecalledSet({
          userId: Option.some(userId),
          submissionId,
          qualificationPathId: pathId,
          ...context,
          status,
          createdAt,
        })

        if (Option.isNone(inserted)) {
          return Option.none()
        }

        const { id } = inserted.value

        const rows = items.map((item, index) => ({
          recalledQuestionSetId: id,
          position: index + 1,
          ...item,
          createdAt,
        }))

        if (Arr.isReadonlyArrayNonEmpty(rows)) {
          yield* statements.addRecalledQuestions(rows)
        }

        return Option.some({
          id,
          qualificationPathId: pathId,
          context,
          items,
          status,
          editorReply: Option.none(),
          createdAt,
        })
      }, InfrastructureError.wrap('SubmissionRepository')),
      findRecalledQuestionSet: Effect.fn(
        'Submissions.SqlSubmissionRepository.findRecalledQuestionSet',
      )(function* (userId, submissionId) {
        const found = yield* records.findRecalledSetBySubmission({ userId, submissionId })

        if (Option.isNone(found)) {
          return Option.none()
        }

        const items = yield* records.findRecalledQuestions([found.value.id])

        return Option.some(toRecalledQuestionSet(found.value, items))
      }, InfrastructureError.wrap('SubmissionRepository')),
      lock: Effect.fn('Submissions.SqlSubmissionRepository.lock')(function* (submission) {
        return yield* tables[submission.type].lock(submission.id)
      }, InfrastructureError.wrap('SubmissionRepository')),
      changeStatus: Effect.fn('Submissions.SqlSubmissionRepository.changeStatus')(function* (
        submission,
        status,
        editorReply,
      ) {
        const change = { id: submission.id, status, editorReply }

        if (submission.type === questionReportSubmission) {
          const changed = yield* statements.changeQuestionReportStatus(change)

          return changed.length > 0
        }

        yield* tables[submission.type].changeStatus(change)

        return true
      }, InfrastructureError.wrap('SubmissionRepository')),
      lockByAuthor: Effect.fn('Submissions.SqlSubmissionRepository.lockByAuthor')(function* (
        userId,
      ) {
        for (const type of submissionKindsInLockOrder) {
          yield* tables[type].lockByAuthor(userId)
        }
      }, InfrastructureError.wrap('SubmissionRepository')),
      anonymizeAuthor: Effect.fn('Submissions.SqlSubmissionRepository.anonymizeAuthor')(function* (
        userId,
      ) {
        yield* statements.clearQuestionReportAuthor(userId)

        yield* statements.anonymizeRecalledSets(userId)
        yield* statements.removeUserFromAppReportPaths(userId)
        yield* statements.anonymizeAppReports(userId)
      }, InfrastructureError.wrap('SubmissionRepository')),
    })
  }),
)
