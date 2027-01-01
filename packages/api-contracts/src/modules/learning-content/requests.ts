import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { ExternalUrl } from '@inzpro/domain/common/external-url'
import {
  ByteSize,
  ContentAssetId,
  ImageMediaType,
  maxPdfUploadSize,
  maxImageUploadSize,
} from '@inzpro/domain/modules/learning-content/content-asset'
import {
  EditionTextKind,
  ContentAvailability,
  DocumentEditionId,
  DocumentPageNumber,
} from '@inzpro/domain/modules/learning-content/document-edition'
import {
  DocumentSectionAddress,
  SectionPosition,
} from '@inzpro/domain/modules/learning-content/document-section-address'
import { DocumentSectionStatus } from '@inzpro/domain/modules/learning-content/document-section-status'
import { EliWarningIndex } from '@inzpro/domain/modules/learning-content/eli-build'
import {
  discoverEliAmendments,
  EliArticleDesignation,
  EliStateDate,
  listedEliAmendments,
} from '@inzpro/domain/modules/learning-content/eli-build'
import { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import { EliIdentifier, EliInput } from '@inzpro/domain/modules/learning-content/eli-identifier'
import {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import {
  QuestionDifficulty,
  PathImportance,
} from '@inzpro/domain/modules/learning-content/question-draft'
import {
  QuestionDraftVersion,
  VerificationReasoning,
  WithdrawalReason,
  expertVerification,
  sourceVerification,
} from '@inzpro/domain/modules/learning-content/question-draft'
import {
  canBeEssential,
  QuestionReferenceKind,
  QuestionReferencePosition,
  hasDistinctReferences,
  maximumQuestionReferences,
} from '@inzpro/domain/modules/learning-content/question-reference'
import { RevisionChangeKind } from '@inzpro/domain/modules/learning-content/question-revision'
import { maxDocumentSearchLength } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  ReferenceDocumentKind,
  ReferenceDocumentCode,
  ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import {
  RecalledQuestionSetId,
  RecalledQuestionPosition,
} from '@inzpro/domain/modules/submissions/recalled-question-set'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { RichContent, hasRichContent } from '@inzpro/rich-content/rich-content'
import { Schema } from 'effect'
import { OffsetPagination } from '~api-contracts/utils/pagination.js'
import { CursorPagination } from '~api-contracts/utils/pagination.js'

export const WrittenQuestionParams = Schema.Struct({ questionId: WrittenQuestionId })

export const WrittenDraftParams = Schema.Struct({
  questionId: WrittenQuestionId,
  revisionId: QuestionRevisionId,
})

export const OralQuestionParams = Schema.Struct({ questionId: OralQuestionId })

export const OralDraftParams = Schema.Struct({
  ...OralQuestionParams.fields,
  revisionId: OralRevisionId,
})

export const GetReferenceDocumentsParams = Schema.Struct({
  qualificationPathId: QualificationPathId,
})

export const GetReferenceDocumentParams = Schema.Struct({
  qualificationPathId: QualificationPathId,
  code: ReferenceDocumentCode,
})

export const LinkedQuestionsQuery = Schema.Struct({
  address: DocumentSectionAddress,
  ...CursorPagination.fields,
  editionId: Schema.optionalKey(DocumentEditionId),
})

export const RequestContentUploadPayload = Schema.Struct({
  mediaType: ImageMediaType,
  size: ByteSize.check(Schema.isLessThanOrEqualTo(maxImageUploadSize)),
})

export const ContentUploadParams = Schema.Struct({ assetId: ContentAssetId })

export const DraftReference = Schema.Struct({
  documentId: ReferenceDocumentId,
  address: Schema.NullOr(DocumentSectionAddress),
  page: Schema.NullOr(DocumentPageNumber),
  kind: QuestionReferenceKind,
  isCritical: Schema.Boolean,
}).check(
  Schema.makeFilter(reference => reference.address === null || reference.page === null, {
    message: 'A reference cites an address or a page, not both.',
  }),
  Schema.makeFilter(reference => !reference.isCritical || canBeEssential(reference.kind), {
    message: 'A topic reference cannot be essential.',
  }),
)

export type DraftReference = typeof DraftReference.Type

export const draftReferences = Schema.Array(DraftReference).check(
  Schema.isMaxLength(maximumQuestionReferences),
  Schema.makeFilter(hasDistinctReferences, { message: 'The references must differ.' }),
)

export const draftRichContent = RichContent.check(
  Schema.makeFilter(hasRichContent, { message: 'Enter text or add an image.' }),
)

export const draftPathIds = Schema.optionalKey(Schema.Array(QualificationPathId))

export const ReferenceVerification = Schema.Struct({
  position: QuestionReferencePosition,
  editionId: DocumentEditionId,
  reasoning: VerificationReasoning,
})

export type ReferenceVerification = typeof ReferenceVerification.Type

export const DraftVerification = Schema.Union([
  Schema.Struct({
    kind: Schema.Literal(sourceVerification),
    references: Schema.Array(ReferenceVerification).check(
      Schema.isMaxLength(maximumQuestionReferences),
    ),
  }),
  Schema.Struct({ kind: Schema.Literal(expertVerification), reasoning: VerificationReasoning }),
])

export type DraftVerification = typeof DraftVerification.Type

export const VerifyDraftPayload = Schema.Struct({
  noChecksReason: Schema.optionalKey(VerificationReasoning),
  version: QuestionDraftVersion,
  verification: DraftVerification,
})

export type VerifyDraftPayload = typeof VerifyDraftPayload.Type

export const PublishDraftPayload = Schema.Struct({
  version: QuestionDraftVersion,
  // CONTRACT: Null for the first publication of a question, and only then.
  changeKind: Schema.NullOr(RevisionChangeKind),
})

export type PublishDraftPayload = typeof PublishDraftPayload.Type

export const WithdrawRevisionPayload = Schema.Struct({ reason: WithdrawalReason })

export type WithdrawRevisionPayload = typeof WithdrawRevisionPayload.Type

export const ReleaseDraftPayload = Schema.Struct({
  version: QuestionDraftVersion,
  reason: VerificationReasoning,
})

export type ReleaseDraftPayload = typeof ReleaseDraftPayload.Type

export const DiscardDraftQuery = Schema.Struct({
  version: Schema.FiniteFromString.pipe(Schema.decodeTo(QuestionDraftVersion)),
})

export const SetQuestionPathsPayload = Schema.Struct({
  pathIds: Schema.Array(QualificationPathId),
})

export const OpenDraftQuery = Schema.Struct({ workItemId: Schema.optional(WorkItemId) })

export const RecallSource = Schema.Struct({
  itemId: WorkItemId,
  sourceId: RecalledQuestionSetId,
  position: RecalledQuestionPosition,
})

export type RecallSource = typeof RecallSource.Type

export const SourceDocumentPayload = Schema.Struct({
  kind: ReferenceDocumentKind,
  code: ReferenceDocumentCode,
  abbreviation: Schema.NonEmptyString.check(Schema.isTrimmed()),
  title: Schema.NonEmptyString.check(Schema.isTrimmed()),
  description: Schema.NullOr(Schema.NonEmptyString.check(Schema.isTrimmed())),
  eliIdentifier: Schema.NullOr(Schema.NonEmptyString.check(Schema.isTrimmed())),
})

export const EditionParams = Schema.Struct({ editionId: DocumentEditionId })

export const EditionSharingPayload = Schema.Struct({
  availability: ContentAvailability,
  downloadable: Schema.Boolean,
})

export const EditionPayload = Schema.Struct({
  ...EditionSharingPayload.fields,
  label: Schema.NonEmptyString.check(Schema.isTrimmed()),
  textKind: EditionTextKind,
  effectiveFrom: UtcIsoDateTime,
  externalUrl: ExternalUrl,
  pdfAssetId: Schema.NullOr(ContentAssetId),
  baseText: Schema.NullOr(Schema.NonEmptyString),
  amendingProvisions: Schema.Array(Schema.NonEmptyString),
  stateDate: Schema.NullOr(UtcIsoDateTime),
})

export const SourcePdfUploadPayload = Schema.Struct({
  size: ByteSize.check(Schema.isLessThanOrEqualTo(maxPdfUploadSize)),
})

const maxListedEliAmendments = 100

export const EliAmendingProvision = Schema.Struct({
  identifier: EliIdentifier,
  article: EliArticleDesignation,
})

export const EliAmendments = Schema.Union([
  Schema.Struct({
    mode: Schema.Literal(listedEliAmendments),
    stateDate: EliStateDate,
    provisions: Schema.NonEmptyArray(EliAmendingProvision).check(
      Schema.isMaxLength(maxListedEliAmendments),
    ),
  }),
  Schema.Struct({ mode: Schema.Literal(discoverEliAmendments), stateDate: EliStateDate }),
])

export type EliAmendments = typeof EliAmendments.Type

export const StartEliBuildPayload = Schema.Struct({
  identifier: EliInput,
  amendments: Schema.optionalKey(EliAmendments),
})

export const EliBuildParams = Schema.Struct({ buildId: EliBuildId })

export const SaveUnitPayload = Schema.Struct({
  parentAddress: Schema.NullOr(DocumentSectionAddress),
  originalAddress: Schema.NullOr(DocumentSectionAddress),
  address: DocumentSectionAddress,
  position: SectionPosition,
  title: Schema.NullOr(Schema.NonEmptyString),
  marker: Schema.NullOr(Schema.NonEmptyString),
  status: DocumentSectionStatus,
  content: Schema.NullOr(RichContent),
  warning: Schema.NullOr(
    Schema.Struct({
      buildId: EliBuildId,
      index: EliWarningIndex,
    }),
  ),
})

export const RemoveUnitPayload = Schema.Struct({ address: DocumentSectionAddress })

export const RecordRelocationPayload = Schema.Struct({
  fromAddress: DocumentSectionAddress,
  toAddress: DocumentSectionAddress,
  reason: Schema.NonEmptyString.check(Schema.isTrimmed()),
})

export const AnalyzeEditionImpactPayload = Schema.Struct({
  fromEditionId: DocumentEditionId,
  toEditionId: DocumentEditionId,
})

export const DocumentEditionQuery = Schema.Struct({
  editionId: Schema.optionalKey(DocumentEditionId),
})

export const SourceDocumentsQuery = Schema.Struct({
  ...OffsetPagination.fields,
  search: Schema.optional(Schema.String.check(Schema.isMaxLength(maxDocumentSearchLength))),
})

export const WrittenClassification = Schema.Struct({
  difficulty: Schema.NullOr(QuestionDifficulty),
  importance: Schema.Array(
    Schema.Struct({ pathId: QualificationPathId, importance: PathImportance }),
  ).check(
    Schema.makeFilter(
      entries => new Set(entries.map(entry => entry.pathId)).size === entries.length,
    ),
  ),
})

export type WrittenClassification = typeof WrittenClassification.Type

export const OralClassification = Schema.Struct({
  ...WrittenClassification.fields,
  drawing: Schema.NullOr(Schema.Boolean),
  calculation: Schema.NullOr(Schema.Boolean),
  experience: Schema.NullOr(Schema.Boolean),
})

export type OralClassification = typeof OralClassification.Type
