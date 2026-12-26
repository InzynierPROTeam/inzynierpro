import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  appReportSubmission,
  questionReportSubmission,
  recalledQuestionSetSubmission,
} from '@inzpro/domain/modules/submissions/submission'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Array as Arr, Effect, Option } from 'effect'
import {
  type RecallAssessment,
  type WorkItemSource,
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

const nothing = {
  category: Option.none(),
  comment: Option.none(),
  text: Option.none(),
  pageUrl: Option.none(),
  location: Option.none(),
  revisionId: Option.none(),
  examPart: Option.none(),
  examDate: Option.none(),
  recalls: [],
}

const contentOf = (
  submission: SubmissionForEditors,
  assessments: ReadonlyArray<RecallAssessment>,
) => {
  switch (submission.type) {
    case questionReportSubmission: {
      const { report } = submission

      return {
        ...nothing,
        category: Option.some(report.kind),
        comment: report.comment,
        location: Option.some(report.location),
        revisionId: Option.some(report.target.revisionId),
        editorReply: report.editorReply,
      }
    }

    case appReportSubmission: {
      const { report } = submission

      return {
        ...nothing,
        category: Option.some(report.category),
        text: Option.some(report.text),
        pageUrl: Option.some(report.pageUrl),
        editorReply: report.editorReply,
      }
    }

    case recalledQuestionSetSubmission: {
      const { set } = submission

      return {
        ...nothing,
        examPart: Option.some(set.context.examPart),
        examDate: set.context.examDate,
        editorReply: set.editorReply,
        recalls: set.items.map((item, index) => {
          const position = index + 1

          const assessed = assessments.find(
            entry => entry.sourceId === set.id && entry.position === position,
          )

          return {
            ...item,
            sourceId: set.id,
            position,
            assessment: Option.fromUndefinedOr(assessed?.assessment),
            questionId: Option.flatMap(Option.fromUndefinedOr(assessed), entry => entry.questionId),
          }
        }),
      }
    }
  }
}

const detailsOf = (
  source: WorkItemSource,
  submission: SubmissionForEditors,
  assessments: ReadonlyArray<RecallAssessment>,
) => ({
  ...contentOf(submission, assessments),
  id: source.id,
  type: source.type,
  path: source.path,
  attached: source.attached,
  clientVersion: submission.clientVersion,
  locationId: submission.locationId,
  examSession: submission.examSession,
  chamber: submission.chamber,
})

export const execute = Effect.fn('SubmissionProcessing.ListWorkSourcesQuery.execute')(function* ({
  actorId,
  itemId,
  page,
}: Input) {
  const staffAccess = yield* StaffAccess
  const workItemSources = yield* WorkItemSources
  const submissionsForEditors = yield* SubmissionsForEditors
  const editorialQuestions = yield* EditorialQuestions

  yield* staffAccess.require(actorId, workItemsHandlePermission)

  const sources = yield* workItemSources.list(itemId, page)

  const submissions = yield* submissionsForEditors.byReferences(
    sources.data.map(SubmissionReferencePolicy.toSubmissionReference),
  )

  const assessments = yield* workItemSources.assessments(
    sources.data
      .filter(source => source.type === recalledQuestionSetSubmission)
      .map(source => source.id),
  )

  const details = Arr.getSomes(
    sources.data.map(source =>
      Option.map(
        Arr.findFirst(submissions, submission => idOf(submission) === source.id),
        submission => detailsOf(source, submission, assessments),
      ),
    ),
  )

  const previews = yield* editorialQuestions.previews(
    Arr.getSomes(details.map(source => source.revisionId)),
    [],
  )

  return {
    ...sources,
    data: details.map(source => ({
      ...source,
      preview: Option.flatMap(source.revisionId, revisionId =>
        Arr.findFirst(previews, preview => preview.revisionId === revisionId),
      ),
    })),
  }
})
