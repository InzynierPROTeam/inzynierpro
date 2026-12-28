import {
  appReportSubmission,
  questionReportSubmission,
  recalledQuestionSetSubmission,
} from '@inzpro/domain/modules/submissions/submission'
import { Array as Arr, DateTime, Effect, Option } from 'effect'
import type { SubmissionForEditors } from '~backend/modules/submissions/public.js'

import type * as GetWorkItemContextQuery from '../application/GetWorkItemContextQuery.js'
import type { WorkItemContextSource } from './WorkItemContextToolkit.js'

type Context = Effect.Success<ReturnType<typeof GetWorkItemContextQuery.execute>>

const nothing = {
  category: null,
  comment: null,
  text: null,
  location: null,
  revisionId: null,
  questionId: null,
  examPart: null,
  examDate: null,
  recalls: [],
}

const reported = (
  submission: SubmissionForEditors,
  { previews, assessments }: Context,
): Omit<WorkItemContextSource, 'type' | 'path' | 'examSession' | 'chamber'> => {
  switch (submission.type) {
    case questionReportSubmission: {
      const { report } = submission
      const { revisionId } = report.target
      const preview = Arr.findFirst(previews, candidate => candidate.revisionId === revisionId)

      return {
        ...nothing,
        category: report.kind,
        comment: Option.getOrNull(report.comment),
        location: report.location,
        revisionId,
        questionId: Option.getOrNull(Option.map(preview, found => found.questionId)),
      }
    }

    case appReportSubmission: {
      const { report } = submission

      return { ...nothing, category: report.category, text: report.text }
    }

    case recalledQuestionSetSubmission: {
      const { set } = submission

      return {
        ...nothing,
        examPart: set.context.examPart,
        examDate: Option.getOrNull(Option.map(set.context.examDate, DateTime.formatIso)),
        recalls: set.items.map((item, index) => {
          const position = index + 1

          const assessed = Arr.findFirst(
            assessments,
            entry => entry.sourceId === set.id && entry.position === position,
          )

          return {
            position,
            text: item.text,
            wordingCertainty: item.wordingCertainty,
            note: Option.getOrNull(item.note),
            assessment: Option.getOrNull(Option.map(assessed, entry => entry.assessment)),
            questionId: Option.getOrNull(Option.flatMap(assessed, entry => entry.questionId)),
          }
        }),
      }
    }
  }
}

export const toWorkItemContext = (context: Context) => {
  const { item, questions, sources } = context

  return {
    id: item.id,
    kind: item.kind,
    status: item.status,
    priority: item.priority,
    title: Option.getOrNull(item.title),
    description: item.description,
    chamberDataReason: Option.getOrNull(item.chamberDataReason),
    questions: questions.map(({ type, targetId }) => ({ kind: type, questionId: targetId })),
    sources: {
      total: sources.meta.total,
      page: sources.meta.page,
      items: sources.data.map(({ source, submission }) => ({
        type: source.type,
        path: Option.getOrNull(source.path),
        examSession: Option.getOrNull(submission.examSession),
        chamber: Option.getOrNull(submission.chamber),
        ...reported(submission, context),
      })),
    },
  }
}
