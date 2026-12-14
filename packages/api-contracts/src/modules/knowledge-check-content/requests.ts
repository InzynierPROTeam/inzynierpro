import {
  KnowledgeCheckFormat,
  KnowledgeCheckStateFilter,
  OralKnowledgeCheckId,
  OralKnowledgeCheckRevisionId,
  ReapprovalFilter,
  hasValidKnowledgeCheckOptions,
  multipleChoiceFormat,
  singleChoiceFormat,
  trueFalseFormat,
} from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import {
  OpenWorkItemFilter,
  QuestionAnswerText,
  QuestionBodyText,
  QuestionDraftVersion,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { catalogueSearch } from '~api-contracts/modules/content-catalogue/requests.js'
import { draftRichContent } from '~api-contracts/modules/learning-content/requests.js'
import { OralQuestionParams } from '~api-contracts/modules/oral-content/requests.js'
import { OffsetPagination } from '~api-contracts/utils/pagination.js'

export const KnowledgeCheckCatalogueQuery = Schema.Struct({
  ...OffsetPagination.fields,
  search: catalogueSearch,
  categoryId: Schema.optional(OralQuestionCategoryId),
  pathId: Schema.optional(QualificationPathId),
  state: Schema.optional(KnowledgeCheckStateFilter),
  reapproval: Schema.optional(ReapprovalFilter),
  openWorkItems: Schema.optional(OpenWorkItemFilter),
})

export type KnowledgeCheckCatalogueQuery = typeof KnowledgeCheckCatalogueQuery.Type

export const KnowledgeCheckOption = Schema.Struct({
  text: QuestionAnswerText,
  isCorrect: Schema.Boolean,
})

const sharedContentFields = {
  prompt: QuestionBodyText,
  explanation: draftRichContent,
}

const trueFalseContentFields = {
  ...sharedContentFields,
  format: Schema.Literal(trueFalseFormat),
  correctAnswer: Schema.Boolean,
}

const choiceContentFields = {
  ...sharedContentFields,
  format: Schema.Literals([singleChoiceFormat, multipleChoiceFormat]),
  options: Schema.Array(KnowledgeCheckOption),
}

const validOptions = Schema.makeFilter(
  (content: {
    readonly format: KnowledgeCheckFormat
    readonly options: ReadonlyArray<typeof KnowledgeCheckOption.Type>
  }) => hasValidKnowledgeCheckOptions(content.format, content.options),
  { message: 'The options do not match the format of the check.' },
)

export const KnowledgeCheckContent = Schema.Union([
  Schema.Struct(trueFalseContentFields),
  Schema.Struct(choiceContentFields).check(validOptions),
])

export type KnowledgeCheckContent = typeof KnowledgeCheckContent.Type

export const SaveKnowledgeCheckDraftPayload = Schema.Union([
  Schema.Struct({ version: QuestionDraftVersion, ...trueFalseContentFields }),
  Schema.Struct({ version: QuestionDraftVersion, ...choiceContentFields }).check(validOptions),
])

export const KnowledgeCheckParams = Schema.Struct({
  ...OralQuestionParams.fields,
  checkId: OralKnowledgeCheckId,
})

export const KnowledgeCheckRevisionParams = Schema.Struct({
  ...KnowledgeCheckParams.fields,
  revisionId: OralKnowledgeCheckRevisionId,
})

export const PublishKnowledgeCheckDraftPayload = Schema.Struct({
  version: QuestionDraftVersion,
  oralRevisionId: OralRevisionId,
})

export const ReapproveKnowledgeCheckPayload = Schema.Struct({
  oralRevisionId: OralRevisionId,
})
