import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { Uuid } from '@inzpro/domain/common/id'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { SectionPosition } from '@inzpro/domain/modules/learning-content/document-section-address'
import { EliBuildId, EliUnitCount } from '@inzpro/domain/modules/learning-content/eli-build'
import { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { QuestionContentRevisionKind } from '@inzpro/domain/modules/learning-content/question-content-revision'
import { VerificationReasoning } from '@inzpro/domain/modules/learning-content/question-draft'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  InterpretationVersion,
  SyllabusAdvisory,
  SyllabusBlocker,
  SyllabusChange,
  SyllabusChangeAspect,
  SyllabusEditionId,
} from '@inzpro/domain/modules/learning-content/syllabus'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { ExamPart } from '@inzpro/domain/modules/preparation/exam-access'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { AppReportCategory } from '@inzpro/domain/modules/submissions/app-report'
import {
  QuestionReportKind,
  QuestionReportLocation,
} from '@inzpro/domain/modules/submissions/question-report'
import { WordingCertainty } from '@inzpro/domain/modules/submissions/recalled-question-set'
import { ChamberDataReason } from '@inzpro/domain/modules/work-items/chamber-data-check'
import { ChamberWorkTargetType } from '@inzpro/domain/modules/work-items/work-item'
import {
  WorkItemCount,
  WorkSourceCount,
  RedactionField,
  WorkKind,
  WorkPriority,
  WorkStatus,
  WorkItemId,
  WorkEvent,
  WorkSource,
  Assessment,
} from '@inzpro/domain/modules/work-items/work-item'
import { Schema } from 'effect'
import { OffsetPaginatedResponse } from '~api-contracts/utils/pagination.js'

import {
  DocumentSection,
  EditionTree,
  EliAmendmentChange,
  ResolvedRichContent,
} from '../learning-content/responses.js'

export const WorkItem = Schema.Struct({
  id: WorkItemId,
  title: Schema.NullOr(Schema.String),
  chamberDataReason: Schema.NullOr(ChamberDataReason),
  description: Schema.String,
  kind: WorkKind,
  status: WorkStatus,
  priority: WorkPriority,
  assigneeId: Schema.NullOr(UserId),
  assigneeName: Schema.NullOr(Schema.String),
  needsReassignment: Schema.Boolean,
  submissionCount: WorkSourceCount,
  createdAt: UtcIsoDateTime,
  updatedAt: UtcIsoDateTime,
  previousId: Schema.NullOr(WorkItemId),
  resolvingRevisionId: Schema.NullOr(Uuid),
  mergedInto: Schema.NullOr(WorkItemId),
})

export type WorkItem = typeof WorkItem.Type

const SyllabusReviewDocument = Schema.Struct({
  id: ReferenceDocumentId,
  abbreviation: Schema.NonEmptyString,
  title: Schema.NonEmptyString,
})

export const SyllabusReview = Schema.Struct({
  editionId: SyllabusEditionId,
  seriesName: Schema.NonEmptyString,
  number: Schema.NonEmptyString,
  interpretationVersion: Schema.NullOr(InterpretationVersion),
  confirmedAt: Schema.NullOr(UtcIsoDateTime),
  itemCount: Schema.Int,
  differences: Schema.Array(
    Schema.Struct({
      change: SyllabusChange,
      title: Schema.NonEmptyString,
      aspects: Schema.Array(SyllabusChangeAspect),
    }),
  ),
  blockers: Schema.Array(
    Schema.Struct({ blocker: SyllabusBlocker, title: Schema.NullOr(Schema.NonEmptyString) }),
  ),
  advisories: Schema.Array(
    Schema.Struct({
      advisory: SyllabusAdvisory,
      pathId: QualificationPathId,
      document: Schema.NullOr(SyllabusReviewDocument),
      section: Schema.NullOr(Schema.NonEmptyString),
      questionIds: Schema.Array(WrittenQuestionId),
    }),
  ),
  paths: Schema.Array(
    Schema.Struct({
      pathId: QualificationPathId,
      chamberName: Schema.NonEmptyString,
      name: Schema.NonEmptyString,
      documentCount: Schema.Int,
      addedDocuments: Schema.Array(SyllabusReviewDocument),
      droppedDocuments: Schema.Array(SyllabusReviewDocument),
    }),
  ),
})

export type SyllabusReview = typeof SyllabusReview.Type

export const EditionReview = Schema.Struct({
  editionId: DocumentEditionId,
  buildId: EliBuildId,
  label: Schema.String,
  unitCount: EliUnitCount,
  amendingActs: Schema.Array(EliIdentifier),
  addedCount: Schema.NullOr(EliUnitCount),
  removedCount: Schema.NullOr(EliUnitCount),
  changedCount: Schema.NullOr(EliUnitCount),
  warnings: EditionTree.fields.warnings,
})

export type EditionReview = typeof EditionReview.Type

export const EditionReviewChanges = OffsetPaginatedResponse(
  Schema.Struct({
    before: DocumentSection,
    after: DocumentSection,
    beforePosition: SectionPosition,
    afterPosition: SectionPosition,
    buildIdentifier: EliIdentifier,
    instructions: Schema.Array(EliAmendmentChange),
    manualInstructions: Schema.Array(Schema.String),
  }),
)

export type EditionReviewChanges = typeof EditionReviewChanges.Type

export const ReferenceCheckDetails = Schema.Struct({
  canResolve: Schema.Boolean,
  beforeLabel: Schema.NonEmptyString,
  afterLabel: Schema.NonEmptyString,
  verification: Schema.NullOr(VerificationReasoning),
  fragments: Schema.Array(
    Schema.Struct({
      beforeAddress: Schema.NullOr(DocumentSectionAddress),
      afterAddress: Schema.NullOr(DocumentSectionAddress),
      before: Schema.NullOr(DocumentSection),
      after: Schema.NullOr(DocumentSection),
      decision: Schema.NullOr(
        Schema.Struct({
          itemId: WorkItemId,
          reasoning: VerificationReasoning,
        }),
      ),
    }),
  ),
})

export type ReferenceCheckDetails = typeof ReferenceCheckDetails.Type

export const WorkPage = OffsetPaginatedResponse(WorkItem)

export type WorkPage = typeof WorkPage.Type

export const WorkTarget = Schema.Struct({
  type: QuestionContentRevisionKind,
  targetId: Uuid,
  questionText: Schema.NullOr(Schema.String),
  revisionId: Schema.NullOr(Uuid),
  oralBody: Schema.NullOr(ResolvedRichContent),
  solution: Schema.NullOr(ResolvedRichContent),
  answers: Schema.Array(Schema.Struct({ text: Schema.String, correct: Schema.Boolean })),
})

export type WorkTarget = typeof WorkTarget.Type

export const WorkHistoryEntry = Schema.Struct({
  id: Uuid,
  kind: WorkEvent,
  actor: Schema.NullOr(Schema.String),
  value: Schema.NullOr(Schema.String),
  sourceId: Schema.NullOr(Uuid),
  relatedId: Schema.NullOr(Uuid),
  assignee: Schema.NullOr(Schema.String),
  position: Schema.NullOr(Schema.Int),
  reason: Schema.NullOr(Schema.String),
  createdAt: UtcIsoDateTime,
})

export type WorkHistoryEntry = typeof WorkHistoryEntry.Type

export const WorkRecall = Schema.Struct({
  sourceId: Uuid,
  position: Schema.Int,
  text: Schema.String,
  note: Schema.NullOr(Schema.String),
  wordingCertainty: WordingCertainty,
  assessment: Schema.NullOr(Assessment),
  questionId: Schema.NullOr(Uuid),
})

export type WorkRecall = typeof WorkRecall.Type

export const WorkSourceDetails = Schema.Struct({
  recalls: Schema.Array(WorkRecall),
  id: Uuid,
  type: WorkSource,
  path: Schema.NullOr(Schema.String),
  attached: Schema.Boolean,
  category: Schema.NullOr(Schema.Union([QuestionReportKind, AppReportCategory])),
  comment: Schema.NullOr(Schema.String),
  text: Schema.NullOr(Schema.String),
  pageUrl: Schema.NullOr(Schema.String),
  clientVersion: Schema.NullOr(Schema.String),
  location: Schema.NullOr(QuestionReportLocation),
  locationId: Schema.NullOr(Uuid),
  revisionId: Schema.NullOr(Uuid),
  examSession: Schema.NullOr(Schema.String),
  chamber: Schema.NullOr(Schema.String),
  examPart: Schema.NullOr(ExamPart),
  examDate: Schema.NullOr(UtcIsoDateTime),
  editorReply: Schema.NullOr(Schema.String),
  questionText: Schema.NullOr(Schema.String),
  current: Schema.NullOr(Schema.Boolean),
  oralBody: Schema.NullOr(ResolvedRichContent),
  solution: Schema.NullOr(ResolvedRichContent),
  answers: Schema.Array(Schema.Struct({ text: Schema.String, correct: Schema.Boolean })),
  questionId: Schema.NullOr(Uuid),
})

export type WorkSourceDetails = typeof WorkSourceDetails.Type

export const WorkRedaction = Schema.Struct({
  id: Uuid,
  sourceId: Uuid,
  field: RedactionField,
  position: Schema.Int,
  expiresAt: UtcIsoDateTime,
})

export type WorkRedaction = typeof WorkRedaction.Type

export const WorkTargetsResponse = OffsetPaginatedResponse(WorkTarget)

export type WorkTargetsResponse = typeof WorkTargetsResponse.Type

export const WorkRedactionsResponse = OffsetPaginatedResponse(WorkRedaction)

export type WorkRedactionsResponse = typeof WorkRedactionsResponse.Type

export const WorkCounts = Schema.Struct({ mine: WorkItemCount, unassigned: WorkItemCount })

export type WorkCounts = typeof WorkCounts.Type

export const WorkAssigneesResponse = OffsetPaginatedResponse(
  Schema.Struct({ id: UserId, name: Schema.String }),
)

export type WorkAssigneesResponse = typeof WorkAssigneesResponse.Type

export const WorkPathsResponse = OffsetPaginatedResponse(
  Schema.Struct({ id: QualificationPathId, name: Schema.String }),
)

export type WorkPathsResponse = typeof WorkPathsResponse.Type

export const WorkHistoryResponse = OffsetPaginatedResponse(WorkHistoryEntry)

export type WorkHistoryResponse = typeof WorkHistoryResponse.Type

export const WorkSourcesResponse = OffsetPaginatedResponse(WorkSourceDetails)

export type WorkSourcesResponse = typeof WorkSourcesResponse.Type

export const CatalogueQuestion = Schema.Struct({
  id: Uuid,
  type: QuestionContentRevisionKind,
  name: Schema.String,
})

export type CatalogueQuestion = typeof CatalogueQuestion.Type

export const Catalogue = OffsetPaginatedResponse(CatalogueQuestion)

export type Catalogue = typeof Catalogue.Type

export const Original = Schema.Struct({ original: Schema.String })

export type Original = typeof Original.Type

export const ChamberDataCheck = Schema.Struct({
  chamberType: ChamberWorkTargetType,
  chamberId: Uuid,
  reason: ChamberDataReason,
  examSessionId: Schema.NullOr(ExamSessionId),
})

export type ChamberDataCheck = typeof ChamberDataCheck.Type
