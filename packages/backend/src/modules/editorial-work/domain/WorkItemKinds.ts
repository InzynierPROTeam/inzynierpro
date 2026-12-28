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
  workStatusDismissed,
  workSourceValues,
  questionFixWorkKindValues,
  chamberWorkTargetTypeValues,
  workKindChamberDataCheck,
  workKindContentProposal,
  workKindChamberUpdateProposal,
  workPriorityHigh,
  workPriorityLow,
  workPriorityNormal,
  workSourceEliBuild,
  workTargetDocumentEdition,
  workKindEditionReview,
  workKindPersonalDataCheck,
  workKindReferenceCheck,
  workKindSyllabusReview,
  workTargetSyllabusEdition,
  type WorkSourceType,
  type WorkTargetType,
} from '@inzpro/domain/modules/work-items/work-item'

export const replyClosing = 'reply'
export const replyIfAttachedClosing = 'replyIfAttached'

export const publishEditionClosing = 'publishEdition'

export const resolveReferenceClosing = 'resolveReference'

export const confirmSyllabusClosing = 'confirmSyllabus'

export const confirmationClosing = 'confirmation'

export const clearedConditionClosing = 'clearedCondition'

export const applyProposalClosing = 'applyProposal'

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
  [workKindSyllabusReview]: {
    priority: (): WorkPriority => workPriorityNormal,
    targets: [workTargetSyllabusEdition],
    sources: [],
    closing: confirmSyllabusClosing,
  },
  [workKindPersonalDataCheck]: {
    priority: (): WorkPriority => workPriorityNormal,
    targets: [],
    sources: [],
    closing: confirmationClosing,
  },
  [workKindChamberDataCheck]: {
    priority: (): WorkPriority => workPriorityNormal,
    targets: chamberWorkTargetTypeValues,
    sources: [],
    closing: clearedConditionClosing,
  },
  [workKindContentProposal]: {
    priority: (): WorkPriority => workPriorityNormal,
    targets: questionContentRevisionKindValues,
    sources: [],
    closing: replyIfAttachedClosing,
  },
  [workKindChamberUpdateProposal]: {
    priority: (): WorkPriority => workPriorityNormal,
    targets: chamberWorkTargetTypeValues,
    sources: [],
    closing: applyProposalClosing,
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
  workKinds[kind].closing === confirmSyllabusClosing ||
  workKinds[kind].closing === resolveReferenceClosing ||
  workKinds[kind].closing === clearedConditionClosing ||
  workKinds[kind].closing === applyProposalClosing

const isClosedByConfirmation = (kind: WorkKind) => workKinds[kind].closing === confirmationClosing

export const allowsManualTransition = (kind: WorkKind, from: WorkStatus, to: WorkStatus) => {
  if (isClosedByConfirmation(kind)) {
    return to !== workStatusDismissed
  }

  return !hasDedicatedResolution(kind) || (isActiveWork(from) && isActiveWork(to))
}

const keepsItsWork = (kind: WorkKind) =>
  hasDedicatedResolution(kind) || isClosedByConfirmation(kind)

export const allowsWorkTransfer = (from: WorkKind, to: WorkKind) =>
  !keepsItsWork(from) && !keepsItsWork(to)

export const acceptsTarget = (kind: WorkKind, type: WorkTargetType) =>
  workKinds[kind].targets.some(accepted => accepted === type)

export const acceptsSource = (kind: WorkKind, type: WorkSourceType) =>
  workKinds[kind].sources.some(accepted => accepted === type)

export const takesQuestionFix = (kind: WorkKind) =>
  questionFixWorkKindValues.some(accepted => accepted === kind)

export const isSettledByWorkflow = (kind: WorkKind) => hasDedicatedResolution(kind)

export const answersSubmissions = (kind: WorkKind, sourceCount: number) =>
  workKinds[kind].closing === replyClosing ||
  (workKinds[kind].closing === replyIfAttachedClosing && sourceCount > 0)
