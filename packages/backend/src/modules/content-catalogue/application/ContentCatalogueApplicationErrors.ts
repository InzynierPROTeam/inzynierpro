import { Schema } from 'effect'

export class CatalogueQuestionNotFound extends Schema.TaggedError<
  CatalogueQuestionNotFound,
  { readonly brand: unique symbol }
>()('CatalogueQuestionNotFound', {}) {}

export class CatalogueDocumentMaterialNotFound extends Schema.TaggedError<
  CatalogueDocumentMaterialNotFound,
  { readonly brand: unique symbol }
>()('CatalogueDocumentMaterialNotFound', {}) {}
