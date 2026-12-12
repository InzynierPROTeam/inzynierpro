import { questionContentRevisionKindValues } from '@inzpro/domain/modules/learning-content/question-content-revision'
import type { AppReportCategory } from '@inzpro/domain/modules/submissions/app-report'
import type { QuestionReportKind } from '@inzpro/domain/modules/submissions/question-report'
import { type WorkPriority, workSourceValues } from '@inzpro/domain/modules/work-items/work-item'

export const workKinds = {
  question_issue: {
    priority: (reason: QuestionReportKind): WorkPriority =>
      reason === 'wrong_answer' || reason === 'outdated_legal_basis' ? 'high' : 'normal',
    targets: questionContentRevisionKindValues,
    sources: ['question_report'],
    closing: 'reply',
  },
  recalled_questions: {
    priority: (): WorkPriority => 'normal',
    targets: [],
    sources: ['recalled_question_set'],
    closing: 'reply',
  },
  app_issue: {
    priority: (reason: AppReportCategory): WorkPriority => (reason === 'idea' ? 'low' : 'normal'),
    targets: [],
    sources: ['app_report'],
    closing: 'reply',
  },
  task: {
    priority: (): WorkPriority => 'normal',
    targets: questionContentRevisionKindValues,
    sources: workSourceValues,
    closing: 'replyIfAttached',
  },
} as const
