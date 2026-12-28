import { Schema } from 'effect'
import { Uuid } from '~domain/common/id.js'
import { questionContentRevisionKindValues } from '~domain/modules/learning-content/question-content-revision.js'
import {
  questionReportSubmission,
  recalledQuestionSetSubmission,
  appReportSubmission,
} from '~domain/modules/submissions/submission.js'

export const workSearchMaxLength = 150
export const workTextMaxLength = 4000
export const workStatusActive = 'active'

export const WorkItemId = Uuid.pipe(Schema.brand('WorkItemId'))

export type WorkItemId = typeof WorkItemId.Type

export const workKindQuestionIssue = 'question_issue'
export const workKindRecalledQuestions = 'recalled_questions'
export const workKindAppIssue = 'app_issue'
export const workKindEditionReview = 'edition_review'
export const workKindReferenceCheck = 'reference_check'
export const workKindSyllabusReview = 'syllabus_review'
export const workKindTask = 'task'
export const workKindChamberDataCheck = 'chamber_data_check'
export const workKindPersonalDataCheck = 'personal_data_check'
export const workKindContentProposal = 'content_proposal'
export const workKindChamberUpdateProposal = 'chamber_update_proposal'

export const workKindValues = [
  workKindQuestionIssue,
  workKindRecalledQuestions,
  workKindAppIssue,
  workKindTask,
  workKindEditionReview,
  workKindSyllabusReview,
  workKindReferenceCheck,
  workKindPersonalDataCheck,
  workKindChamberDataCheck,
  workKindContentProposal,
  workKindChamberUpdateProposal,
] as const

export const WorkKind = Schema.Literals(workKindValues)

export type WorkKind = typeof WorkKind.Type

export const questionFixWorkKindValues = [
  workKindQuestionIssue,
  workKindReferenceCheck,
  workKindTask,
  workKindContentProposal,
] as const

export const workStatusOpen = 'open'
export const workStatusInProgress = 'in_progress'
export const workStatusDone = 'done'
export const workStatusDismissed = 'dismissed'
export const workStatusMerged = 'merged'

export const workAssigneeMe = 'me'
export const workAssigneeUnassigned = 'unassigned'
export const workAssigneeValues = [workAssigneeMe, workAssigneeUnassigned] as const

export const workTransitionStatusValues = [
  workStatusOpen,
  workStatusInProgress,
  workStatusDone,
  workStatusDismissed,
] as const

export const workStatusValues = [...workTransitionStatusValues, workStatusMerged] as const

export const WorkStatus = Schema.Literals(workStatusValues)

export type WorkStatus = typeof WorkStatus.Type

export const workPriorityUrgent = 'urgent'
export const workPriorityHigh = 'high'
export const workPriorityNormal = 'normal'
export const workPriorityLow = 'low'

export const workPriorityValues = [
  workPriorityUrgent,
  workPriorityHigh,
  workPriorityNormal,
  workPriorityLow,
] as const

export const WorkPriority = Schema.Literals(workPriorityValues)

export type WorkPriority = typeof WorkPriority.Type

export const workSortPriority = 'priority'
export const workSortCreatedAt = 'createdAt'
export const workSortValues = [workSortPriority, workSortCreatedAt] as const
export const WorkSort = Schema.Literals(workSortValues)

export type WorkSort = typeof WorkSort.Type

export const workEventStatus = 'status'
export const workEventPriority = 'priority'
export const workEventAssignment = 'assignment'
export const workEventAttached = 'attached'
export const workEventDetached = 'detached'
export const workEventMoved = 'moved'
export const workEventMerged = 'merged'
export const workEventNote = 'note'
export const workEventRedaction = 'redaction'
export const workEventRestored = 'restored'
export const workEventAssessment = 'assessment'

export const workEventDeveloped = 'developed'
export const workEventFix = 'fix'

export const workEventValues = [
  workEventStatus,
  workEventPriority,
  workEventAssignment,
  workEventAttached,
  workEventDetached,
  workEventMoved,
  workEventMerged,
  workEventNote,
  workEventRedaction,
  workEventRestored,
  workEventAssessment,
  workEventFix,
  workEventDeveloped,
] as const

export const WorkEvent = Schema.Literals(workEventValues)

export type WorkEvent = typeof WorkEvent.Type

export const workSourceValues = [
  questionReportSubmission,
  recalledQuestionSetSubmission,
  appReportSubmission,
] as const

export const WorkSource = Schema.Literals(workSourceValues)

export type WorkSource = typeof WorkSource.Type

export const workSourceEliBuild = 'eli_build'
export const workSourceTypeValues = [...workSourceValues, workSourceEliBuild] as const

export const WorkSourceType = Schema.Literals(workSourceTypeValues)

export type WorkSourceType = typeof WorkSourceType.Type

export const workTargetDocumentEdition = 'document_edition'
export const workTargetSyllabusEdition = 'syllabus_edition'

export const workTargetGeneralChamber = 'general_chamber'
export const workTargetDistrictChamber = 'district_chamber'

export const chamberWorkTargetTypeValues = [
  workTargetGeneralChamber,
  workTargetDistrictChamber,
] as const

export const ChamberWorkTargetType = Schema.Literals(chamberWorkTargetTypeValues)

export type ChamberWorkTargetType = typeof ChamberWorkTargetType.Type

export const workTargetTypeValues = [
  ...questionContentRevisionKindValues,
  workTargetDocumentEdition,
  workTargetSyllabusEdition,
  ...chamberWorkTargetTypeValues,
] as const

export const WorkTargetType = Schema.Literals(workTargetTypeValues)

export type WorkTargetType = typeof WorkTargetType.Type

export const assessmentCandidate = 'candidate'
export const assessmentDuplicate = 'duplicate'
export const assessmentUnusable = 'unusable'

export const assessmentValues = [
  assessmentCandidate,
  assessmentDuplicate,
  assessmentUnusable,
] as const

export const Assessment = Schema.Literals(assessmentValues)

export type Assessment = typeof Assessment.Type

export const redactionFieldComment = 'comment'
export const redactionFieldText = 'text'
export const redactionFieldNote = 'note'

export const redactionFieldValues = [
  redactionFieldComment,
  redactionFieldText,
  redactionFieldNote,
] as const

export const RedactionField = Schema.Literals(redactionFieldValues)

export type RedactionField = typeof RedactionField.Type

export const WorkItemCount = Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)).pipe(
  Schema.brand('WorkItemCount'),
)

export type WorkItemCount = typeof WorkItemCount.Type

export const WorkSourceCount = Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)).pipe(
  Schema.brand('WorkSourceCount'),
)

export type WorkSourceCount = typeof WorkSourceCount.Type
