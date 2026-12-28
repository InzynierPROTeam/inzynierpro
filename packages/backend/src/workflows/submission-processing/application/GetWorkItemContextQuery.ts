import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  questionReportSubmission,
  recalledQuestionSetSubmission,
} from '@inzpro/domain/modules/submissions/submission'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Array as Arr, Effect, Option } from 'effect'
import {
  WorkItemDescriptions,
  WorkItemNotFound,
  WorkItemSources,
} from '~backend/modules/editorial-work/public.js'
import { EditorialQuestions } from '~backend/modules/learning-content/public.js'
import { StaffAccess } from '~backend/modules/staff/public.js'
import {
  type SubmissionForEditors,
  SubmissionsForEditors,
} from '~backend/modules/submissions/public.js'
import type { OffsetPageRequest } from '~backend/runtime/database/OffsetPagination.js'

import * as SubmissionReferencePolicy from '../domain/SubmissionReferencePolicy.js'

type Input = {
  readonly actorId: UserId
  readonly itemId: WorkItemId
  readonly page: OffsetPageRequest<never>
}

const idOf = (submission: SubmissionForEditors) =>
  submission.type === recalledQuestionSetSubmission ? submission.set.id : submission.report.id

export const execute = Effect.fn('SubmissionProcessing.GetWorkItemContextQuery.execute')(
  function* ({ actorId, itemId, page }: Input) {
    const staffAccess = yield* StaffAccess
    const workItemDescriptions = yield* WorkItemDescriptions
    const workItemSources = yield* WorkItemSources
    const submissionsForEditors = yield* SubmissionsForEditors
    const editorialQuestions = yield* EditorialQuestions

    yield* staffAccess.require(actorId, workItemsHandlePermission)

    const description = yield* workItemDescriptions.describe(itemId)

    if (Option.isNone(description)) {
      return yield* new WorkItemNotFound()
    }

    const sources = yield* workItemSources.list(itemId, page)

    const submissions = yield* submissionsForEditors.byReferences(
      sources.data.map(SubmissionReferencePolicy.toSubmissionReference),
    )

    const assessments = yield* workItemSources.assessments(
      sources.data
        .filter(source => source.type === recalledQuestionSetSubmission)
        .map(source => source.id),
    )

    const reportedRevisionIds = Arr.getSomes(
      submissions.map(submission =>
        submission.type === questionReportSubmission
          ? Option.some(submission.report.target.revisionId)
          : Option.none(),
      ),
    )

    const previews = yield* editorialQuestions.previews(reportedRevisionIds, [])

    return {
      ...description.value,
      assessments,
      previews,
      sources: {
        meta: sources.meta,
        data: Arr.getSomes(
          sources.data.map(source =>
            Option.map(
              Arr.findFirst(submissions, submission => idOf(submission) === source.id),
              submission => ({ source, submission }),
            ),
          ),
        ),
      },
    }
  },
)
