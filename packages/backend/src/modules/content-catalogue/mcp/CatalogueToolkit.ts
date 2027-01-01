import { Uuid } from '@inzpro/domain/common/id'
import { PageNumber } from '@inzpro/domain/common/pagination'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import {
  oralQuestionRevision,
  QuestionContentRevisionKind,
  writtenQuestionRevision,
} from '@inzpro/domain/modules/learning-content/question-content-revision'
import {
  QuestionDraftState,
  QuestionState,
  QuestionStateFilter,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { Tool, Toolkit } from 'effect/ai'
import {
  WrittenClassification,
  OralClassification,
} from '~backend/modules/learning-content/public.js'
import { StaffAccess } from '~backend/modules/staff/public.js'
import { CurrentStaff } from '~backend/runtime/mcp/CurrentStaff.js'
import { ToolRefused } from '~backend/runtime/mcp/ToolBoundary.js'

import { OralCatalogueReader } from '../application/ports/OralCatalogueReader.js'
import { ReferenceCatalogueReader } from '../application/ports/ReferenceCatalogueReader.js'
import { WrittenCatalogueReader } from '../application/ports/WrittenCatalogueReader.js'

export const documentMaterial = 'document'

export const fragmentMaterial = 'fragment'

export const candidateMaterial = 'candidate'

export const materialTypes = [
  candidateMaterial,
  writtenQuestionRevision,
  oralQuestionRevision,
  documentMaterial,
  fragmentMaterial,
] as const

export const defaultMaterialLimit = 20

export const maximumMaterialLimit = 50

const Text = Schema.NullOr(Schema.String)

const Edition = Schema.Struct({ id: DocumentEditionId, label: Schema.String })

const PathName = Schema.Struct({ id: QualificationPathId, name: Schema.String })

const matchDetails = {
  snippet: Schema.String,
  approximate: Schema.Boolean,
}

const questionMatchFields = {
  ...matchDetails,
  questionId: Uuid,
  body: Schema.String,
  state: QuestionState,
  draftState: QuestionDraftState,
  pathCount: Schema.Int,
  openWorkItemCount: Schema.Int,
}

const rankedFields = {
  ...matchDetails,
  body: Schema.String,
  state: Schema.String,
  reasons: Schema.Array(Schema.String),
}

export const MaterialMatch = Schema.Union([
  Schema.Struct({ ...rankedFields, candidateId: Uuid }),
  Schema.Struct({ ...rankedFields, questionId: Uuid }),
  Schema.Struct({
    ...rankedFields,
    documentId: ReferenceDocumentId,
    address: DocumentSectionAddress,
  }),
  Schema.Struct({ ...rankedFields, documentId: ReferenceDocumentId }),
  Schema.Struct({ ...questionMatchFields, documentAbbreviation: Schema.String }),
  Schema.Struct({ ...questionMatchFields, categoryName: Schema.String }),
  Schema.Struct({
    ...matchDetails,
    documentId: ReferenceDocumentId,
    documentAbbreviation: Schema.String,
    editionId: DocumentEditionId,
    address: DocumentSectionAddress,
    title: Text,
    excerpt: Schema.String,
  }),
  Schema.Struct({
    ...matchDetails,
    documentId: ReferenceDocumentId,
    abbreviation: Schema.String,
    title: Schema.String,
    paths: Schema.Array(PathName),
    currentEdition: Schema.NullOr(Edition),
  }),
])

export const MaterialPage = Schema.Struct({
  type: Schema.Literals(materialTypes),
  total: Schema.Int,
  page: PageNumber,
  items: Schema.Array(MaterialMatch),
})

const Reference = Schema.Struct({
  documentId: ReferenceDocumentId,
  documentAbbreviation: Schema.String,
  address: Schema.NullOr(DocumentSectionAddress),
  page: Schema.NullOr(Schema.Int),
  kind: Schema.String,
  isCritical: Schema.Boolean,
  currentEdition: Schema.NullOr(Edition),
  verifiedEdition: Schema.NullOr(Edition),
  verificationReasoning: Text,
})

export const RevisionContent = Schema.Struct({
  revisionId: Uuid,
  version: Schema.Int,
  body: Schema.String,
  answers: Schema.Array(
    Schema.Struct({
      text: Schema.String,
      isCorrect: Schema.Boolean,
      selectionCount: Schema.Int,
    }),
  ),
  explanation: Text,
  answer: Text,
  expansion: Text,
  classification: Schema.NullOr(Schema.Union([OralClassification, WrittenClassification])),
  references: Schema.Array(Reference),
  verifiedAt: Text,
  expertReasoning: Text,
  withdrawalReason: Text,
  statistics: Schema.Record(Schema.String, Schema.Int),
})

export const RevisionEntry = Schema.Struct({
  revisionId: Uuid,
  changeKind: Text,
  origin: Schema.String,
  createdAt: Schema.String,
  publishedAt: Text,
  withdrawnAt: Text,
  isCurrent: Schema.Boolean,
})

export const QuestionContent = Schema.Struct({
  kind: QuestionContentRevisionKind,
  questionId: Uuid,
  state: QuestionState,
  paths: Schema.Array(PathName),
  document: Schema.NullOr(
    Schema.Struct({ id: ReferenceDocumentId, abbreviation: Schema.String, title: Schema.String }),
  ),
  category: Schema.NullOr(
    Schema.Struct({ id: OralQuestionCategoryId, name: Schema.String, position: Schema.Int }),
  ),
  published: Schema.NullOr(RevisionContent),
  draft: Schema.NullOr(RevisionContent),
  history: Schema.Struct({
    total: Schema.Int,
    page: PageNumber,
    items: Schema.Array(RevisionEntry),
  }),
})

export const FragmentContent = Schema.Struct({
  documentId: ReferenceDocumentId,
  edition: Edition,
  units: Schema.Array(
    Schema.Struct({
      address: DocumentSectionAddress,
      parentAddress: Schema.NullOr(DocumentSectionAddress),
      marker: Text,
      title: Text,
      status: Schema.String,
      markdown: Schema.String,
    }),
  ),
})

const SearchMaterial = Tool.make('search_material', {
  description:
    'Searches candidates, written questions, oral questions, documents or units of current document editions. Narrow by text, document, unit address (with documentId), qualification path and, for questions, state. Use similarTo with a candidate or question id for near duplicates. Results are paged.',
  parameters: Schema.Struct({
    type: Schema.Literals(materialTypes),
    similarTo: Schema.optionalKey(Uuid),
    text: Schema.optionalKey(Schema.String),
    documentId: Schema.optionalKey(ReferenceDocumentId),
    address: Schema.optionalKey(DocumentSectionAddress),
    pathId: Schema.optionalKey(QualificationPathId),
    state: Schema.optionalKey(QuestionStateFilter),
    page: Schema.optionalKey(PageNumber),
    limit: Schema.optionalKey(
      Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: maximumMaterialLimit })),
    ),
  }),
  success: MaterialPage,
  failure: ToolRefused,
  dependencies: [
    CurrentStaff,
    StaffAccess,
    WrittenCatalogueReader,
    OralCatalogueReader,
    ReferenceCatalogueReader,
  ],
}).annotate(Tool.Readonly, true)

const ReadQuestion = Tool.make('read_question', {
  description:
    'Returns a question with its published revision, its draft, references, aggregate answer statistics and the history of revisions. Content is Markdown.',
  parameters: Schema.Struct({
    kind: QuestionContentRevisionKind,
    questionId: Uuid,
    historyPage: Schema.optionalKey(PageNumber),
  }),
  success: QuestionContent,
  failure: ToolRefused,
  dependencies: [CurrentStaff, StaffAccess, WrittenCatalogueReader, OralCatalogueReader],
}).annotate(Tool.Readonly, true)

const ReadFragment = Tool.make('read_fragment', {
  description:
    'Returns a unit of a document with everything nested in it, as Markdown. Reads the current edition unless editionId names another.',
  parameters: Schema.Struct({
    documentId: ReferenceDocumentId,
    address: DocumentSectionAddress,
    editionId: Schema.optionalKey(DocumentEditionId),
  }),
  success: FragmentContent,
  failure: ToolRefused,
  dependencies: [CurrentStaff, StaffAccess, ReferenceCatalogueReader],
}).annotate(Tool.Readonly, true)

export const CatalogueToolkit = Toolkit.make(SearchMaterial, ReadQuestion, ReadFragment)
