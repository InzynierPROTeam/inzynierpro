import { Uuid } from '@inzpro/domain/common/id'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import {
  GuidelinesKind,
  GuidelinesVersionNumber,
} from '@inzpro/domain/modules/guidelines/guidelines'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { KnowledgeCheckFormat } from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import {
  OralQuestionCategoryId,
  OralSubcategoryId,
} from '@inzpro/domain/modules/learning-content/oral-question-category'
import {
  oralQuestionRevision,
  writtenQuestionRevision,
} from '@inzpro/domain/modules/learning-content/question-content-revision'
import { maximumQuestionReferences } from '@inzpro/domain/modules/learning-content/question-reference'
import { QuestionReferenceKind } from '@inzpro/domain/modules/learning-content/question-reference'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { RegionalSourceKind } from '@inzpro/domain/modules/learning-content/regional-question-link'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { RecalledQuestionSetId } from '@inzpro/domain/modules/submissions/recalled-question-set'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Schema } from 'effect'
import { Tool, Toolkit } from 'effect/ai'
import {
  CandidateConversions,
  GuidelinesVersions,
  ProposalWork,
} from '~backend/modules/editorial-work/public.js'
import {
  WrittenClassification,
  OralClassification,
} from '~backend/modules/learning-content/public.js'
import {
  RegionalLinks,
  ContentProposals,
  KnowledgeCheckDrafts,
  OralQuestionDrafts,
  WrittenQuestionDrafts,
} from '~backend/modules/learning-content/public.js'
import { EditionComparisons, ReferenceDocuments } from '~backend/modules/sources/public.js'
import { StaffAccess, StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { CurrentStaff } from '~backend/runtime/mcp/CurrentStaff.js'
import { ProposalLimits } from '~backend/runtime/mcp/ProposalLimits.js'
import { ToolRefused } from '~backend/runtime/mcp/ToolBoundary.js'

const regionalFields = {
  examSessionId: Schema.optionalKey(ExamSessionId),
  districtChamberId: DistrictChamberId,
  sourceKind: Schema.optionalKey(RegionalSourceKind),
  recalledSetId: Schema.optionalKey(RecalledQuestionSetId),
}

export const RegionalLink = Schema.Struct(regionalFields)
const AnswerInput = Schema.Struct({ text: Schema.String, isCorrect: Schema.Boolean })

export const ReferenceInput = Schema.Struct({
  documentId: ReferenceDocumentId,
  address: Schema.optionalKey(DocumentSectionAddress),
  page: Schema.optionalKey(Schema.Int),
  kind: QuestionReferenceKind,
  isCritical: Schema.Boolean,
})

export type ReferenceInput = typeof ReferenceInput.Type

const ReadSource = Schema.Struct({
  documentId: ReferenceDocumentId,
  editionId: DocumentEditionId,
  address: DocumentSectionAddress,
})

const references = Schema.Array(ReferenceInput).check(Schema.isMaxLength(maximumQuestionReferences))

const provenanceFields = {
  guidelinesVersions: Schema.NonEmptyArray(
    Schema.Struct({ kind: GuidelinesKind, version: GuidelinesVersionNumber }),
  ),
  sources: Schema.Array(ReadSource).check(Schema.isMaxLength(maximumQuestionReferences)),
}

export const Proposal = Schema.Struct({
  targetId: Uuid,
  revisionId: Uuid,
  workItemId: WorkItemId,
  needsCompatibilityCheck: Schema.Boolean,
})

const provenanceDescription =
  'Pass every {kind, version} read in guidelinesVersions, including general and the proposal kind, from read_guidelines and, in sources, every unit you read with its edition, including each unit a reference names. Markdown fields accept only what the editor supports.'

const dependencies = [
  RegionalLinks,
  CurrentStaff,
  ProposalLimits,
  StaffAccess,
  StaffChanges,
  Transaction,
  WrittenQuestionDrafts,
  OralQuestionDrafts,
  KnowledgeCheckDrafts,
  CandidateConversions,
  GuidelinesVersions,
  ProposalWork,
  ContentProposals,
  ReferenceDocuments,
  EditionComparisons,
]

const propose = <Name extends string, Parameters extends Schema.Struct.Fields>(
  name: Name,
  description: string,
  parameters: Parameters,
) =>
  Tool.make(name, {
    description: `${description} ${provenanceDescription} Saves a draft for an editor to check; nothing is published.`,
    parameters: Schema.Struct(parameters),
    success: Proposal,
    failure: ToolRefused,
    dependencies,
  }).annotate(Tool.Destructive, false)

const candidates = {
  candidateIds: Schema.optionalKey(Schema.NonEmptyArray(Uuid)),
  pathReason: Schema.optionalKey(Schema.NonEmptyString),
}

const pathIds = Schema.optionalKey(Schema.Array(QualificationPathId))

export const ContentProposalToolkit = Toolkit.make(
  Tool.make('add_regional_link', {
    description: 'Record a chamber report on an oral question without changing its revision.',
    parameters: Schema.Struct({ ...regionalFields, questionId: OralQuestionId }),
    success: Schema.Struct({ questionId: OralQuestionId }),
    failure: ToolRefused,
    dependencies,
  }).annotate(Tool.Destructive, false),
  propose('propose_written_question', 'Proposes a new written question with three answers.', {
    documentId: ReferenceDocumentId,
    ...candidates,
    pathIds,
    body: Schema.String,
    classification: Schema.optionalKey(WrittenClassification),
    answers: Schema.Array(AnswerInput),
    explanation: Schema.String,
    references,
    ...provenanceFields,
  }),
  propose('propose_oral_question', 'Proposes a new oral question with its model answer.', {
    regionalLinks: Schema.optionalKey(Schema.Array(RegionalLink)),
    categoryId: OralQuestionCategoryId,
    ...candidates,
    subcategoryId: Schema.optionalKey(OralSubcategoryId),
    pathIds,
    body: Schema.String,
    classification: Schema.optionalKey(OralClassification),
    expansion: Schema.optionalKey(Schema.String),
    answer: Schema.String,
    references,
    ...provenanceFields,
  }),
  propose(
    'propose_knowledge_check',
    'Proposes a knowledge check for a published oral question. Give correctAnswer for true_false, options otherwise.',
    {
      questionId: OralQuestionId,
      readRevisionId: OralRevisionId,
      format: KnowledgeCheckFormat,
      prompt: Schema.String,
      correctAnswer: Schema.optionalKey(Schema.Boolean),
      options: Schema.optionalKey(Schema.Array(AnswerInput)),
      explanation: Schema.String,
      ...provenanceFields,
    },
  ),
  propose(
    'propose_question_fix',
    'Proposes a new draft of an existing question, optionally for a work item about it. readRevisionId is the revision you read. Send the whole content: body, references and, for a written question, answers and explanation, or for an oral one, answer.',
    {
      kind: Schema.Literals([writtenQuestionRevision, oralQuestionRevision]),
      questionId: Uuid,
      readRevisionId: Uuid,
      body: Schema.String,
      answers: Schema.optionalKey(Schema.Array(AnswerInput)),
      explanation: Schema.optionalKey(Schema.String),
      classification: Schema.optionalKey(
        Schema.NullOr(Schema.Union([OralClassification, WrittenClassification])),
      ),
      expansion: Schema.optionalKey(Schema.NullOr(Schema.String)),
      answer: Schema.optionalKey(Schema.String),
      references,
      ...candidates,
      workItemId: Schema.optionalKey(WorkItemId),
      ...provenanceFields,
    },
  ),
)
