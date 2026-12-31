import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import {
  OralQuestionId,
  OralRegionalLinkId,
  OralRevisionId,
  moveDirections,
} from '@inzpro/domain/modules/learning-content/oral-question'
import {
  OralQuestionCategoryId,
  OralSubcategoryId,
} from '@inzpro/domain/modules/learning-content/oral-question-category'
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
import { Schema } from 'effect'
import { catalogueSearch } from '~api-contracts/modules/content-catalogue/requests.js'
import { OralClassification } from '~api-contracts/modules/learning-content/requests.js'
import { RecallSource } from '~api-contracts/modules/learning-content/requests.js'
import {
  draftPathIds,
  draftReferences,
  draftRichContent,
} from '~api-contracts/modules/learning-content/requests.js'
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

export const OralDraftContent = Schema.Struct({
  body: draftRichContent,
  classification: Schema.optionalKey(Schema.NullOr(OralClassification)),
  expansion: Schema.optionalKey(Schema.NullOr(draftRichContent)),
  answer: draftRichContent,
  references: draftReferences,
})

export type OralDraftContent = typeof OralDraftContent.Type

export const OralQuestionParams = Schema.Struct({ questionId: OralQuestionId })

export const OralDraftParams = Schema.Struct({
  ...OralQuestionParams.fields,
  revisionId: OralRevisionId,
})

export const CreateOralQuestionPayload = Schema.Struct({
  recall: Schema.optional(RecallSource),
  categoryId: OralQuestionCategoryId,
  subcategoryId: Schema.optionalKey(OralSubcategoryId),
  pathIds: draftPathIds,
  ...OralDraftContent.fields,
})

export const SaveOralDraftPayload = Schema.Struct({
  version: QuestionDraftVersion,
  ...OralDraftContent.fields,
})

export const ReorderOralQuestionPayload = Schema.Struct({
  neighborId: OralQuestionId,
  direction: Schema.Literals(moveDirections),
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
