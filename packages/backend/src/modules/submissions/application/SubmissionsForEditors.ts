import type { Uuid } from '@inzpro/domain/common/id'
import type { OffsetPage } from '@inzpro/domain/common/pagination'
import type { RecalledQuestionPosition } from '@inzpro/domain/modules/submissions/recalled-question-set'
import { recalledQuestionSetSubmission } from '@inzpro/domain/modules/submissions/submission'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Context, DateTime, Effect, Layer, Option } from 'effect'
import { ExamCalendar } from '~backend/modules/qualifications/public.js'
import type { OffsetPageRequest } from '~backend/runtime/database/OffsetPagination.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  SubmissionRecord,
  SubmissionRedaction,
  SubmissionReference,
} from '../domain/Submission.js'
import { SubmissionReader } from './ports/SubmissionReader.js'
import { describeRecalledSet } from './SubmissionDescription.js'

export type SubmissionForEditors = SubmissionRecord & {
  readonly examSession: Option.Option<string>
  readonly chamber: Option.Option<string>
}

export class SubmissionsForEditors extends Context.Service<
  SubmissionsForEditors,
  {
    readonly byReferences: (
      references: ReadonlyArray<SubmissionReference>,
    ) => Effect.Effect<ReadonlyArray<SubmissionForEditors>, InfrastructureError>
    readonly hasRecalledQuestion: (
      setId: Uuid,
      position: RecalledQuestionPosition,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly redactions: (
      itemId: WorkItemId,
      page: OffsetPageRequest<never>,
    ) => Effect.Effect<OffsetPage<SubmissionRedaction>, InfrastructureError>
    readonly original: (
      itemId: WorkItemId,
      redactionId: Uuid,
    ) => Effect.Effect<Option.Option<string>, InfrastructureError>
  }
>()('backend/submissions/SubmissionsForEditors') {
  static readonly layer = Layer.effect(
    SubmissionsForEditors,
    Effect.gen(function* () {
      const submissionReader = yield* SubmissionReader
      const examCalendar = yield* ExamCalendar

      const withContext = Effect.fnUntraced(function* (record: SubmissionRecord) {
        if (record.type !== recalledQuestionSetSubmission) {
          return { ...record, examSession: Option.none(), chamber: Option.none() }
        }

        const { examSession, districtChamber } = yield* describeRecalledSet(
          examCalendar,
          record.set,
        )

        return {
          ...record,
          examSession: Option.some(examSession.name),
          chamber: Option.map(districtChamber, chamber => chamber.name),
        }
      })

      return SubmissionsForEditors.of({
        byReferences: Effect.fn('Submissions.SubmissionsForEditors.byReferences')(
          function* (references) {
            const records = yield* submissionReader.findByReferences(references)

            return yield* Effect.forEach(records, withContext, { concurrency: 'unbounded' })
          },
        ),
        hasRecalledQuestion: Effect.fn('Submissions.SubmissionsForEditors.hasRecalledQuestion')(
          (setId, position) => submissionReader.findRecalledQuestion(setId, position),
        ),
        redactions: Effect.fn('Submissions.SubmissionsForEditors.redactions')(
          function* (itemId, page) {
            return yield* submissionReader.redactions(itemId, yield* DateTime.now, page)
          },
        ),
        original: Effect.fn('Submissions.SubmissionsForEditors.original')(
          function* (itemId, redactionId) {
            return yield* submissionReader.original(itemId, redactionId, yield* DateTime.now)
          },
        ),
      })
    }),
  )
}
