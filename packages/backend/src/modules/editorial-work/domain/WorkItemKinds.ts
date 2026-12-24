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
  type WorkKind,
  type WorkStatus,
  workStatusOpen,
  workStatusInProgress,
  workSourceValues,
  workPriorityHigh,
  workPriorityLow,
  workPriorityNormal,
  workSourceEliBuild,
  workTargetDocumentEdition,
  workKindEditionReview,
  workKindReferenceCheck,
  workKindQuestionIssue,
  type WorkSourceType,
  type WorkTargetType,
} from '@inzpro/domain/modules/work-items/work-item'

export const replyClosing = 'reply'
export const replyIfAttachedClosing = 'replyIfAttached'

export const publishEditionClosing = 'publishEdition'

export const resolveReferenceClosing = 'resolveReference'

export const workKinds = {
  [workKindReferenceCheck]: {
    priority: (): WorkPriority => workPriorityNormal,
    targets: questionContentRevisionKindValues,
    sources: [],
    closing: resolveReferenceClosing,
  },
  [workKindEditionReview]: {
    priority: (): WorkPriority => workPriorityNormal,
    targets: [workTargetDocumentEdition],
    sources: [workSourceEliBuild],
    closing: publishEditionClosing,
  },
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

export const isActiveWork = (status: WorkStatus) =>
  status === workStatusOpen || status === workStatusInProgress

const hasDedicatedResolution = (kind: WorkKind) =>
  workKinds[kind].closing === publishEditionClosing ||
  workKinds[kind].closing === resolveReferenceClosing

export const allowsManualTransition = (kind: WorkKind, from: WorkStatus, to: WorkStatus) =>
  !hasDedicatedResolution(kind) || (isActiveWork(from) && isActiveWork(to))

export const allowsWorkTransfer = (from: WorkKind, to: WorkKind) =>
  !hasDedicatedResolution(from) && !hasDedicatedResolution(to)

export const acceptsTarget = (kind: WorkKind, type: WorkTargetType) =>
  workKinds[kind].targets.some(accepted => accepted === type)

export const acceptsSource = (kind: WorkKind, type: WorkSourceType) =>
  workKinds[kind].sources.some(accepted => accepted === type)

export const takesQuestionFix = (kind: WorkKind) =>
  kind === workKindQuestionIssue || kind === workKindReferenceCheck

export const isSettledByWorkflow = (kind: WorkKind) => hasDedicatedResolution(kind)

export const answersSubmissions = (kind: WorkKind, sourceCount: number) =>
  workKinds[kind].closing === replyClosing ||
  (workKinds[kind].closing === replyIfAttachedClosing && sourceCount > 0)
