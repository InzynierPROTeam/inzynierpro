import type { Uuid } from '@inzpro/domain/common/id'
import {
  appReportSubmission,
  questionReportSubmission,
  recalledQuestionSetSubmission,
} from '@inzpro/domain/modules/submissions/submission'
import { Array as Arr, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { SubmissionReader } from '../../application/ports/SubmissionReader.js'
import type { SubmissionRecord, SubmissionReference } from '../../domain/Submission.js'
import {
  makeSubmissionPageStatements,
  makeSubmissionReadStatements,
} from './SubmissionReadStatements.js'
import {
  makeSubmissionRecordStatements,
  toAppReport,
  toQuestionReport,
  toRecalledQuestionSet,
} from './SubmissionRecordStatements.js'

export const layer = Layer.effect(
  SubmissionReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const pageStatements = makeSubmissionPageStatements(sql)
    const statements = makeSubmissionReadStatements(sql)
    const records = makeSubmissionRecordStatements(sql)

    const questionReports = Effect.fnUntraced(function* (ids: ReadonlyArray<Uuid>) {
      const found = Arr.isReadonlyArrayNonEmpty(ids) ? yield* records.findQuestionReports(ids) : []

      return found.map((record): SubmissionRecord => ({
        type: questionReportSubmission,
        report: toQuestionReport(record),
        clientVersion: Option.some(record.clientVersion),
        locationId: record.locationId,
      }))
    })

    const recalledSets = Effect.fnUntraced(function* (ids: ReadonlyArray<Uuid>) {
      if (!Arr.isReadonlyArrayNonEmpty(ids)) {
        return []
      }

      const [sets, items] = yield* Effect.all(
        [records.findRecalledSets(ids), records.findRecalledQuestions(ids)],
        { concurrency: 'unbounded' },
      )

      const itemsBySet = Arr.groupBy(items, item => item.recalledQuestionSetId)

      return sets.map((set): SubmissionRecord => ({
        type: recalledQuestionSetSubmission,
        set: toRecalledQuestionSet(set, itemsBySet[set.id] ?? []),
        clientVersion: Option.none(),
        locationId: Option.none(),
      }))
    })

    const appReports = Effect.fnUntraced(function* (ids: ReadonlyArray<Uuid>) {
      const found = Arr.isReadonlyArrayNonEmpty(ids) ? yield* records.findAppReports(ids) : []

      return found.map((record): SubmissionRecord => ({
        type: appReportSubmission,
        report: toAppReport(record),
        clientVersion: Option.some(record.clientVersion),
        locationId: Option.none(),
      }))
    })

    const findAll = Effect.fnUntraced(function* (references: ReadonlyArray<SubmissionReference>) {
      const idsOfType = (type: SubmissionReference['type']) =>
        references.flatMap(reference => (reference.type === type ? [reference.id] : []))

      const found = yield* Effect.all(
        [
          questionReports(idsOfType(questionReportSubmission)),
          recalledSets(idsOfType(recalledQuestionSetSubmission)),
          appReports(idsOfType(appReportSubmission)),
        ],
        { concurrency: 'unbounded' },
      )

      const byId = new Map<string, SubmissionRecord>(
        found
          .flat()
          .map(record => [
            record.type === recalledQuestionSetSubmission ? record.set.id : record.report.id,
            record,
          ]),
      )

      return references.flatMap(({ id }) => Option.toArray(Option.fromUndefinedOr(byId.get(id))))
    })

    return SubmissionReader.of({
      mySubmissions: Effect.fn('Submissions.SqlSubmissionReader.mySubmissions')(function* (
        userId,
        request,
      ) {
        const page = yield* pageStatements.paginate({ userId }, request)
        const data = yield* findAll(page.data)

        return { ...page, data }
      }, InfrastructureError.wrap('SubmissionReader')),
      findByReferences: Effect.fn('Submissions.SqlSubmissionReader.findByReferences')(function* (
        references,
      ) {
        return yield* findAll(references)
      }, InfrastructureError.wrap('SubmissionReader')),
      findWithFreeText: Effect.fn('Submissions.SqlSubmissionReader.findWithFreeText')(function* (
        userId,
      ) {
        return yield* statements.findWithFreeText(userId)
      }, InfrastructureError.wrap('SubmissionReader')),
      findRecalledQuestion: Effect.fn('Submissions.SqlSubmissionReader.findRecalledQuestion')(
        function* (setId, position) {
          return Option.isSome(yield* statements.findRecalledQuestion({ setId, position }))
        },
        InfrastructureError.wrap('SubmissionReader'),
      ),
      redactions: Effect.fn('Submissions.SqlSubmissionReader.redactions')(function* (
        itemId,
        now,
        page,
      ) {
        return yield* statements.paginateRedactions({ itemId, now }, page)
      }, InfrastructureError.wrap('SubmissionReader')),
      original: Effect.fn('Submissions.SqlSubmissionReader.original')(function* (itemId, id, now) {
        const found = yield* statements.findOriginal({ id, itemId, now })

        return Option.map(found, row => row.original)
      }, InfrastructureError.wrap('SubmissionReader')),
    })
  }),
)
