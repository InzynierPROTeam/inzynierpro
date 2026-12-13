import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import {
  OralQuestionId,
  OralRegionalLinkId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import {
  OpenWorkItemFilter,
  QuestionDraftVersion,
  QuestionStateFilter,
} from '@inzpro/domain/modules/learning-content/question-draft'
import {
  RegionalSourceKind,
  recollectionRegionalSource,
} from '@inzpro/domain/modules/learning-content/regional-question-link'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { RecalledQuestionSetId } from '@inzpro/domain/modules/submissions/recalled-question-set'
import { RichContent, hasRichContent } from '@inzpro/rich-content/rich-content'
import { Schema } from 'effect'
import { catalogueSearch } from '~api-contracts/modules/content-catalogue/requests.js'
import { draftPathIds, draftReferences } from '~api-contracts/modules/learning-content/requests.js'
import { OffsetPagination } from '~api-contracts/utils/pagination.js'

export const OralQuestionCatalogueQuery = Schema.Struct({
  ...OffsetPagination.fields,
  search: catalogueSearch,
  categoryId: Schema.optional(OralQuestionCategoryId),
  pathId: Schema.optional(QualificationPathId),
  state: Schema.optional(QuestionStateFilter),
  openWorkItems: Schema.optional(OpenWorkItemFilter),
})

export type OralQuestionCatalogueQuery = typeof OralQuestionCatalogueQuery.Type

export const OralCategoriesQuery = Schema.Struct({
  ...OffsetPagination.fields,
  search: catalogueSearch,
  id: Schema.optional(OralQuestionCategoryId),
})

export const OralChambersQuery = Schema.Struct({
  ...OffsetPagination.fields,
  search: catalogueSearch,
  id: Schema.optional(DistrictChamberId),
})

const oralDraftRichContent = RichContent.check(
  Schema.makeFilter(hasRichContent, { message: 'Enter text or add an image.' }),
)

export const OralDraftContent = Schema.Struct({
  body: oralDraftRichContent,
  answer: oralDraftRichContent,
  references: draftReferences,
})

export type OralDraftContent = typeof OralDraftContent.Type

export const OralQuestionParams = Schema.Struct({ questionId: OralQuestionId })

export const OralDraftParams = Schema.Struct({
  ...OralQuestionParams.fields,
  revisionId: OralRevisionId,
})

export const CreateOralQuestionPayload = Schema.Struct({
  categoryId: OralQuestionCategoryId,
  pathIds: draftPathIds,
  ...OralDraftContent.fields,
})

export const SaveOralDraftPayload = Schema.Struct({
  version: QuestionDraftVersion,
  ...OralDraftContent.fields,
})

export const ReorderOralQuestionPayload = Schema.Struct({
  neighborId: OralQuestionId,
  direction: Schema.Literals(['before', 'after']),
})

export const AddOralRegionalLinkPayload = Schema.Struct({
  districtChamberId: DistrictChamberId,
  recalledSetId: Schema.NullOr(RecalledQuestionSetId),
  sourceKind: Schema.NullOr(RegionalSourceKind),
}).check(
  Schema.makeFilter(
    link => link.recalledSetId === null || link.sourceKind === recollectionRegionalSource,
    {
      message: 'A recalled set requires a recollection source.',
    },
  ),
)

export const OralRegionalLinkParams = Schema.Struct({
  ...OralQuestionParams.fields,
  linkId: OralRegionalLinkId,
})
