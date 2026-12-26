import { ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import { Schema } from 'effect'

export class WrittenQuestionNotFound extends Schema.TaggedError<
  WrittenQuestionNotFound,
  { readonly brand: unique symbol }
>()('WrittenQuestionNotFound', {}) {}

export class OralQuestionNotFound extends Schema.TaggedError<
  OralQuestionNotFound,
  { readonly brand: unique symbol }
>()('OralQuestionNotFound', {}) {}

export class KnowledgeCheckNotFound extends Schema.TaggedError<
  KnowledgeCheckNotFound,
  { readonly brand: unique symbol }
>()('KnowledgeCheckNotFound', {}) {}

export class QuestionDocumentNotFound extends Schema.TaggedError<
  QuestionDocumentNotFound,
  { readonly brand: unique symbol }
>()('QuestionDocumentNotFound', {}) {}

export class OralCategoryNotFound extends Schema.TaggedError<
  OralCategoryNotFound,
  { readonly brand: unique symbol }
>()('OralCategoryNotFound', {}) {}

export class OralCategoryInUse extends Schema.TaggedError<
  OralCategoryInUse,
  { readonly brand: unique symbol }
>()('OralCategoryInUse', {}) {}

export class ReferencedDocumentNotFound extends Schema.TaggedError<
  ReferencedDocumentNotFound,
  { readonly brand: unique symbol }
>()('ReferencedDocumentNotFound', {}) {}

export class ContentImageNotFound extends Schema.TaggedError<
  ContentImageNotFound,
  { readonly brand: unique symbol }
>()('ContentImageNotFound', { assetIds: Schema.Array(ContentAssetId) }) {}
