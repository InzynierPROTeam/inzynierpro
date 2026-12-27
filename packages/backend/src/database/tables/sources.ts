import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { ExternalUrl } from '@inzpro/domain/common/external-url'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import {
  ContentAvailability,
  DocumentEditionId,
  EditionTextKind,
} from '@inzpro/domain/modules/learning-content/document-edition'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { DocumentSectionStatus } from '@inzpro/domain/modules/learning-content/document-section-status'
import {
  EliAmendmentWarningReason,
  EliArticleDesignation,
  EliBuildId,
  EliBuildWarningKind,
  EliWarningIndex,
} from '@inzpro/domain/modules/learning-content/eli-build'
import { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import {
  PathScopeVersion,
  PathScopeVersionId,
} from '@inzpro/domain/modules/learning-content/path-scope'
import {
  PathDocumentPosition,
  ReferenceDocumentCode,
  ReferenceDocumentId,
  ReferenceDocumentKind,
} from '@inzpro/domain/modules/learning-content/reference-document'
import {
  InterpretationVersion,
  KnowledgeDepth,
  SyllabusEditionId,
  SyllabusInterpretationId,
  SyllabusKind,
  SyllabusSeriesId,
} from '@inzpro/domain/modules/learning-content/syllabus'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { RichContent } from '@inzpro/rich-content/rich-content'
import { Schema } from 'effect'
import { Model } from 'effect/schema'
import {
  EliAmendments,
  EliBuildFailureReason,
  EliBuildSummary,
} from '~backend/modules/sources/domain/EliBuildModel.js'
import { SyllabusTarget } from '~backend/modules/sources/domain/syllabi/SyllabusModel.js'
import { jsonColumn, nullableJsonColumn } from '~backend/runtime/database/JsonColumn.js'
import * as Table from '~backend/runtime/database/Table.js'

class ReferenceDocumentsRow extends Model.Class<ReferenceDocumentsRow>(
  'backend/database/ReferenceDocumentsRow',
)({
  id: ReferenceDocumentId,
  kind: ReferenceDocumentKind,
  code: ReferenceDocumentCode,
  abbreviation: Schema.NonEmptyString,
  title: Schema.NonEmptyString,
  description: Model.FieldOption(Schema.NonEmptyString),
  eliIdentifier: Model.FieldOption(Schema.NonEmptyString),
  currentEditionId: Model.FieldOption(DocumentEditionId),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class DocumentEditionsRow extends Model.Class<DocumentEditionsRow>(
  'backend/database/DocumentEditionsRow',
)({
  id: DocumentEditionId,
  documentId: ReferenceDocumentId,
  label: Schema.NonEmptyString,
  textKind: EditionTextKind,
  baseText: Model.FieldOption(Schema.NonEmptyString),
  amendingProvisions: jsonColumn(Schema.Array(Schema.NonEmptyString)),
  stateDate: Model.FieldOption(DateTimeUtc),
  effectiveFrom: DateTimeUtc,
  externalUrl: ExternalUrl,
  pdfAssetId: Model.FieldOption(ContentAssetId),
  availability: ContentAvailability,
  downloadable: Schema.Boolean,
  publishedAt: Model.FieldOption(DateTimeUtc),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class EliBuildsRow extends Model.Class<EliBuildsRow>('backend/database/EliBuildsRow')({
  id: Model.GeneratedByDb(EliBuildId),
  identifier: EliIdentifier,
  editionId: Model.FieldOption(DocumentEditionId),
  report: nullableJsonColumn(EliBuildSummary),
  amendments: nullableJsonColumn(EliAmendments),
  actorId: Model.FieldOption(UserId),
  failureReason: Model.FieldOption(EliBuildFailureReason),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class EliBuildWarningsRow extends Model.Class<EliBuildWarningsRow>(
  'backend/database/EliBuildWarningsRow',
)({
  buildId: EliBuildId,
  position: EliWarningIndex,
  kind: EliBuildWarningKind,
  reason: Model.FieldOption(EliAmendmentWarningReason),
  instruction: Model.FieldOption(Schema.String),
  address: Model.FieldOption(DocumentSectionAddress),
  handled: Schema.Boolean,
  resolutionAddress: Model.FieldOption(DocumentSectionAddress),
}) {}

class EliBuildInstructionsRow extends Model.Class<EliBuildInstructionsRow>(
  'backend/database/EliBuildInstructionsRow',
)({
  buildId: EliBuildId,
  position: Schema.Int,
  identifier: EliIdentifier,
  article: EliArticleDesignation,
  point: Schema.String,
  instruction: Model.FieldOption(Schema.String),
  address: DocumentSectionAddress,
}) {}

class DocumentSectionContentsRow extends Model.Class<DocumentSectionContentsRow>(
  'backend/database/DocumentSectionContentsRow',
)({
  editionId: DocumentEditionId,
  address: DocumentSectionAddress,
  parentAddress: Model.FieldOption(DocumentSectionAddress),
  position: Schema.Int,
  title: Model.FieldOption(Schema.NonEmptyString),
  marker: Model.FieldOption(Schema.NonEmptyString),
  status: DocumentSectionStatus,
  content: nullableJsonColumn(RichContent),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class SectionRelocationsRow extends Model.Class<SectionRelocationsRow>(
  'backend/database/SectionRelocationsRow',
)({
  editionId: DocumentEditionId,
  fromEditionId: DocumentEditionId,
  fromAddress: DocumentSectionAddress,
  toAddress: DocumentSectionAddress,
  reason: Schema.String,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class PathDocumentsRow extends Model.Class<PathDocumentsRow>('backend/database/PathDocumentsRow')({
  qualificationPathId: QualificationPathId,
  documentId: ReferenceDocumentId,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class PathScopeVersionsRow extends Model.Class<PathScopeVersionsRow>(
  'backend/database/PathScopeVersionsRow',
)({
  id: Model.GeneratedByDb(PathScopeVersionId),
  qualificationPathId: QualificationPathId,
  version: PathScopeVersion,
  label: Schema.NonEmptyString,
  actsLabel: Model.FieldOption(Schema.NonEmptyString),
  standardsLabel: Model.FieldOption(Schema.NonEmptyString),
  previousVersionId: Model.FieldOption(PathScopeVersionId),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class PathScopeVersionSessionsRow extends Model.Class<PathScopeVersionSessionsRow>(
  'backend/database/PathScopeVersionSessionsRow',
)({
  scopeVersionId: PathScopeVersionId,
  examSessionId: ExamSessionId,
  listKind: SyllabusKind,
}) {}

class PathScopeDocumentsRow extends Model.Class<PathScopeDocumentsRow>(
  'backend/database/PathScopeDocumentsRow',
)({
  scopeVersionId: PathScopeVersionId,
  qualificationPathId: QualificationPathId,
  documentId: ReferenceDocumentId,
  editionId: Model.FieldOption(DocumentEditionId),
  position: PathDocumentPosition,
  depth: Model.FieldOption(KnowledgeDepth),
  partialScope: Model.FieldOption(Schema.NonEmptyString),
  coveredUnits: jsonColumn(Schema.Array(DocumentSectionAddress)),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

export const referenceDocuments = Table.make('reference_documents', ReferenceDocumentsRow)

export const documentEditions = Table.make('document_editions', DocumentEditionsRow)

class EditionOfficialFilesRow extends Model.Class<EditionOfficialFilesRow>(
  'backend/database/EditionOfficialFilesRow',
)({
  editionId: DocumentEditionId,
  position: Schema.Int,
  assetId: ContentAssetId,
  title: Schema.NonEmptyString,
  sourceUrl: ExternalUrl,
}) {}

export const editionOfficialFiles = Table.make('edition_official_files', EditionOfficialFilesRow)

export const eliBuilds = Table.make('eli_builds', EliBuildsRow)

export const eliBuildWarnings = Table.make('eli_build_warnings', EliBuildWarningsRow)

export const eliBuildInstructions = Table.make('eli_build_instructions', EliBuildInstructionsRow)

export const documentSectionContents = Table.make(
  'document_section_contents',
  DocumentSectionContentsRow,
)

export const sectionRelocations = Table.make('section_relocations', SectionRelocationsRow)

export const pathDocuments = Table.make('path_documents', PathDocumentsRow)

export const pathScopeVersions = Table.make('path_scope_versions', PathScopeVersionsRow)

export const pathScopeVersionSessions = Table.make(
  'path_scope_version_sessions',
  PathScopeVersionSessionsRow,
)

export const pathScopeDocuments = Table.make('path_scope_documents', PathScopeDocumentsRow)

class SyllabusSeriesRow extends Model.Class<SyllabusSeriesRow>(
  'backend/database/SyllabusSeriesRow',
)({
  id: Model.GeneratedByDb(SyllabusSeriesId),
  generalChamberId: GeneralChamberId,
  kind: SyllabusKind,
  name: Schema.NonEmptyString,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class SyllabusEditionsRow extends Model.Class<SyllabusEditionsRow>(
  'backend/database/SyllabusEditionsRow',
)({
  id: Model.GeneratedByDb(SyllabusEditionId),
  seriesId: SyllabusSeriesId,
  number: Schema.NonEmptyString,
  publishedOn: DateTimeUtc,
  stateDate: DateTimeUtc,
  previousEditionId: Model.FieldOption(SyllabusEditionId),
  pdfAssetId: ContentAssetId,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class SyllabusEditionSessionsRow extends Model.Class<SyllabusEditionSessionsRow>(
  'backend/database/SyllabusEditionSessionsRow',
)({
  editionId: SyllabusEditionId,
  examSessionId: ExamSessionId,
}) {}

class SyllabusInterpretationsRow extends Model.Class<SyllabusInterpretationsRow>(
  'backend/database/SyllabusInterpretationsRow',
)({
  id: Model.GeneratedByDb(SyllabusInterpretationId),
  editionId: SyllabusEditionId,
  version: InterpretationVersion,
  authorId: Model.FieldOption(UserId),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class SyllabusItemsRow extends Model.Class<SyllabusItemsRow>('backend/database/SyllabusItemsRow')({
  interpretationId: SyllabusInterpretationId,
  position: Schema.Int,
  title: Schema.NonEmptyString,
  target: jsonColumn(SyllabusTarget),
  partialScope: Model.FieldOption(Schema.NonEmptyString),
  coveredUnits: jsonColumn(Schema.Array(DocumentSectionAddress)),
}) {}

class SyllabusItemPathsRow extends Model.Class<SyllabusItemPathsRow>(
  'backend/database/SyllabusItemPathsRow',
)({
  interpretationId: SyllabusInterpretationId,
  position: Schema.Int,
  qualificationPathId: QualificationPathId,
  depth: Model.FieldOption(KnowledgeDepth),
}) {}

class SyllabusReadingsRow extends Model.Class<SyllabusReadingsRow>(
  'backend/database/SyllabusReadingsRow',
)({
  editionId: SyllabusEditionId,
  unreadableRows: Schema.Int,
  readAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class SyllabusConfirmationsRow extends Model.Class<SyllabusConfirmationsRow>(
  'backend/database/SyllabusConfirmationsRow',
)({
  interpretationId: SyllabusInterpretationId,
  actorId: Model.FieldOption(UserId),
  confirmedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

export const syllabusReadings = Table.make('syllabus_readings', SyllabusReadingsRow)

export const syllabusConfirmations = Table.make('syllabus_confirmations', SyllabusConfirmationsRow)

export const syllabusSeries = Table.make('syllabus_series', SyllabusSeriesRow)

export const syllabusEditions = Table.make('syllabus_editions', SyllabusEditionsRow)

export const syllabusEditionSessions = Table.make(
  'syllabus_edition_sessions',
  SyllabusEditionSessionsRow,
)

export const syllabusInterpretations = Table.make(
  'syllabus_interpretations',
  SyllabusInterpretationsRow,
)

export const syllabusItems = Table.make('syllabus_items', SyllabusItemsRow)

export const syllabusItemPaths = Table.make('syllabus_item_paths', SyllabusItemPathsRow)
