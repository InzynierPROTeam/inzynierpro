import { questionContentRevisionKindValues } from '@inzpro/domain/modules/learning-content/question-content-revision'
import {
  type AppReportCategory,
  ideaAppReport,
} from '@inzpro/domain/modules/submissions/app-report'
import {
  type QuestionReportKind,
  outdatedLegalBasisReport,
  wrongAnswerReport,
} from '@inzpro/domain/modules/submissions/question-report'
import {
  type WorkPriority,
  workSourceValues,
  workPriorityHigh,
  workPriorityLow,
  workPriorityNormal,
} from '@inzpro/domain/modules/work-items/work-item'

export const replyClosing = 'reply'
export const replyIfAttachedClosing = 'replyIfAttached'

export const workKinds = {
  question_issue: {
    priority: (reason: QuestionReportKind): WorkPriority =>
      reason === wrongAnswerReport || reason === outdatedLegalBasisReport
        ? workPriorityHigh
        : workPriorityNormal,
    targets: questionContentRevisionKindValues,
    sources: ['question_report'],
    closing: replyClosing,
  },
  recalled_questions: {
    priority: (): WorkPriority => workPriorityNormal,
    targets: [],
    sources: ['recalled_question_set'],
    closing: replyClosing,
  },
  app_issue: {
    priority: (reason: AppReportCategory): WorkPriority =>
      reason === ideaAppReport ? workPriorityLow : workPriorityNormal,
    targets: [],
    sources: ['app_report'],
    closing: replyClosing,
  },
  task: {
    priority: (): WorkPriority => workPriorityNormal,
    targets: questionContentRevisionKindValues,
    sources: workSourceValues,
    closing: replyIfAttachedClosing,
  },
} as const
