import type {
  EditionPayload,
  SaveUnitPayload,
  SourceDocumentPayload,
} from '@inzpro/api-contracts/modules/learning-content/requests'
import type { EliBuild as EliBuildResponse } from '@inzpro/api-contracts/modules/learning-content/responses'
import type { SourceEdition as SourceEditionDto } from '@inzpro/api-contracts/modules/learning-content/responses'
import type {
  ContentUpload as ContentUploadDto,
  DocumentPackageCandidate as DocumentPackageCandidateDto,
  DocumentSection as DocumentSectionDto,
  LinkedOralQuestion as LinkedOralQuestionDto,
  QuestionReference as QuestionReferenceDto,
  ReferenceExcerpt as ReferenceExcerptDto,
  ReferenceDocument as ReferenceDocumentDto,
  ResolvedRichContent,
} from '@inzpro/api-contracts/modules/learning-content/responses'
import {
  utcIsoDateTimeToDateTimeUtc,
  dateTimeUtcToUtcIsoDateTime,
} from '@inzpro/domain/common/date-time'
import { eliBuildSucceeded } from '@inzpro/domain/modules/learning-content/eli-build'
import { excerptUnit } from '@inzpro/domain/modules/learning-content/question-reference'
import { imageAssetIds, type AnyRichContent } from '@inzpro/rich-content/rich-content'
import type { Effect } from 'effect'
import { Array as Arr, Option } from 'effect'
import type { ContentAssetAddresses } from '~backend/modules/learning-content/application/ContentAssetService.js'
import type { IssuedContentUpload } from '~backend/modules/learning-content/domain/ContentUploadModel.js'
import type { DocumentPackageCandidate } from '~backend/modules/learning-content/domain/DocumentPackageModel.js'
import type { LinkedOralQuestion } from '~backend/modules/learning-content/domain/LinkedQuestionModel.js'
import type {
  QuestionReference,
  ReferenceExcerpt,
} from '~backend/modules/learning-content/domain/QuestionReferenceModel.js'
import type {
  DocumentSection,
  PublishedReferenceDocument,
} from '~backend/modules/learning-content/domain/ReferenceDocumentModel.js'

import type { getEditionSections } from '../application/SourceEditionQuery.js'
import type { EliAmendmentChange } from '../domain/EliBuildModel.js'
import type { EliBuildWarning } from '../domain/EliBuildModel.js'
import type { EliBuildProgress } from '../domain/EliBuildModel.js'
import type { SourceEdition, SourceDocument } from '../domain/SourceModel.js'

export const toContentUploadDto = ({
  assetId,
  uploadUrl,
  expiresAt,
}: IssuedContentUpload): ContentUploadDto => ({
  assetId,
  uploadUrl,
  expiresAt: dateTimeUtcToUtcIsoDateTime(expiresAt),
})

export const toResolvedRichContentDto = (
  content: AnyRichContent,
  addresses: ContentAssetAddresses,
): ResolvedRichContent => ({
  content,
  assets: imageAssetIds(content).map(id => ({ id, url: addresses.get(id) ?? null })),
})

export const toReferenceDocumentDto = (
  document: PublishedReferenceDocument & {
    readonly files: ReadonlyArray<NonNullable<ReferenceDocumentDto['files']>[number]>
  },
): ReferenceDocumentDto => {
  const dto: ReferenceDocumentDto = {
    id: document.id,
    code: document.code,
    kind: document.kind,
    abbreviation: document.abbreviation,
    title: document.title,
    description: Option.getOrNull(document.description),
    edition: {
      id: document.edition.id,
      label: document.edition.label,
      textKind: document.edition.textKind,
      effectiveFrom: dateTimeUtcToUtcIsoDateTime(document.edition.effectiveFrom),
      externalUrl: document.edition.externalUrl,
      availability: document.edition.availability,
      downloadable: document.edition.downloadable,
    },
  }

  return Arr.isReadonlyArrayNonEmpty(document.files) ? { ...dto, files: document.files } : dto
}

export const toDocumentSectionDtos = (
  sections: ReadonlyArray<DocumentSection>,
  addresses: ContentAssetAddresses,
): ReadonlyArray<DocumentSectionDto> =>
  sections.map(section => toDocumentSectionDto(section, addresses))

export const toDocumentSectionDto = (
  section: DocumentSection,
  addresses: ContentAssetAddresses,
): DocumentSectionDto => ({
  address: section.address,
  parentAddress: Option.getOrNull(section.parentAddress),
  title: Option.getOrNull(section.title),
  marker: Option.getOrNull(section.marker),
  status: section.status,
  content: Option.match(section.content, {
    onNone: () => null,
    onSome: content => toResolvedRichContentDto(content, addresses),
  }),
})

export const questionReferenceContents = (references: ReadonlyArray<QuestionReference>) =>
  references.flatMap(reference =>
    Option.match(reference.excerpt, {
      onNone: () => [],
      onSome: ({ items }) =>
        items.flatMap(item =>
          item.kind === excerptUnit ? Option.toArray(item.section.content) : [],
        ),
    }),
  )

const toReferenceExcerptDto = (
  excerpt: ReferenceExcerpt,
  addresses: ContentAssetAddresses,
): ReferenceExcerptDto => ({
  items: excerpt.items.map(item =>
    item.kind === excerptUnit
      ? { ...item, section: toDocumentSectionDto(item.section, addresses) }
      : item,
  ),
  includesSiblings: excerpt.includesSiblings,
})

export const toQuestionReferenceDto = (
  reference: QuestionReference,
  addresses: ContentAssetAddresses,
): QuestionReferenceDto => {
  const dto: QuestionReferenceDto = {
    document: {
      code: reference.documentCode,
      abbreviation: reference.documentAbbreviation,
      title: reference.documentTitle,
    },
    address: Option.getOrNull(reference.address),
    page: Option.getOrNull(reference.page),
    kind: reference.kind,
    isCritical: reference.isCritical,
    isLinked: reference.isLinked,
    excerpt: Option.match(reference.excerpt, {
      onNone: () => null,
      onSome: excerpt => toReferenceExcerptDto(excerpt, addresses),
    }),
  }

  return Option.isSome(reference.historicalEditionId)
    ? { ...dto, historicalEditionId: reference.historicalEditionId.value }
    : dto
}

export const toLinkedOralQuestionDto = (
  question: LinkedOralQuestion,
  addresses: ContentAssetAddresses,
): LinkedOralQuestionDto => ({
  ...question,
  body: toResolvedRichContentDto(question.body, addresses),
})

export const toDocumentPackageCandidateDto = (
  candidate: DocumentPackageCandidate,
): DocumentPackageCandidateDto => ({
  ...candidate,
  pdf: Option.getOrNull(candidate.pdf),
})

export const toDocumentDetails = (input: typeof SourceDocumentPayload.Type) => ({
  ...input,
  description: Option.fromNullishOr(input.description),
  eliIdentifier: Option.fromNullishOr(input.eliIdentifier),
})

export const toSourceDocumentDto = (doc: SourceDocument) => ({
  ...doc,
  description: Option.getOrNull(doc.description),
  eliIdentifier: Option.getOrNull(doc.eliIdentifier),
  currentEditionId: Option.getOrNull(doc.currentEditionId),
})

export const toEditionDetails = (input: typeof EditionPayload.Type) => ({
  ...input,
  effectiveFrom: utcIsoDateTimeToDateTimeUtc(input.effectiveFrom),
  pdfAssetId: Option.fromNullishOr(input.pdfAssetId),
  baseText: Option.fromNullishOr(input.baseText),
  stateDate: Option.map(Option.fromNullishOr(input.stateDate), utcIsoDateTimeToDateTimeUtc),
})

export const toEditionSummary = (edition: SourceEdition) => ({
  id: edition.id,
  documentId: edition.documentId,
  label: edition.label,
  availability: edition.availability,
  publishedAt: Option.getOrNull(Option.map(edition.publishedAt, dateTimeUtcToUtcIsoDateTime)),
})

export const toEditionDto = ({
  edition,
  pdf,
  reviewBuildId,
}: {
  edition: SourceEdition
  reviewBuildId: Option.Option<NonNullable<(typeof SourceEditionDto.Type)['reviewBuildId']>>
  pdf: Option.Option<NonNullable<(typeof SourceEditionDto.Type)['pdf']>>
}) => ({
  reviewBuildId: Option.getOrNull(reviewBuildId),
  pdf: Option.getOrNull(pdf),
  ...edition,
  ...toEditionSummary(edition),
  effectiveFrom: dateTimeUtcToUtcIsoDateTime(edition.effectiveFrom),
  pdfAssetId: Option.getOrNull(edition.pdfAssetId),
  baseText: Option.getOrNull(edition.baseText),
  stateDate: Option.getOrNull(Option.map(edition.stateDate, dateTimeUtcToUtcIsoDateTime)),
})

export const toEliAmendmentChangeDto = ({ instruction, ...change }: EliAmendmentChange) => ({
  ...change,
  ...Option.match(instruction, { onNone: () => ({}), onSome: text => ({ instruction: text }) }),
})

export const toEliBuildDto = (build: EliBuildProgress): EliBuildResponse => {
  if (build.status !== eliBuildSucceeded) {
    return build
  }

  return {
    ...build,
    report: {
      unitCount: build.report.unitCount,
      changes: (build.report.changes ?? []).map(toEliAmendmentChangeDto),
      pdfArticleCount: Option.getOrNull(build.report.pdfArticleCount),
      comparison: Option.getOrNull(build.report.comparison),
      warnings: build.report.warnings.filter(item => !item.handled).map(toWarningDto),
    },
  }
}

export const toUnitEdit = (payload: typeof SaveUnitPayload.Type) => ({
  originalAddress: Option.fromNullishOr(payload.originalAddress),
  warning: Option.fromNullishOr(payload.warning),
  position: payload.position,
  unit: {
    address: payload.address,
    parentAddress: Option.fromNullishOr(payload.parentAddress),
    title: Option.fromNullishOr(payload.title),
    marker: Option.fromNullishOr(payload.marker),
    status: payload.status,
    content: Option.fromNullishOr(payload.content),
  },
})

const toWarningDto = ({ kind, reason, instruction, address }: typeof EliBuildWarning.Type) => ({
  kind,
  address: Option.getOrNull(address),
  ...(reason !== undefined && { reason }),
  ...(instruction !== undefined && { instruction }),
})

export const toEditionWarningDto = (
  warning: Effect.Success<ReturnType<typeof getEditionSections>>['warnings'][number],
) => ({
  ...toWarningDto(warning),
  buildId: warning.buildId,
  index: warning.index,
})

export const toEditionTreeDto = (
  tree: Effect.Success<ReturnType<typeof getEditionSections>>,
  addresses: ContentAssetAddresses,
) => ({
  ...tree,
  sections: toDocumentSectionDtos(tree.sections, addresses),
  previousEditionId: Option.getOrNull(tree.previousEditionId),
  warnings: tree.warnings.map(toEditionWarningDto),
})
