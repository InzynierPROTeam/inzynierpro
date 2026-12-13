import { Schema } from 'effect'
import { errorFields, NotFoundAnnotations } from '~api-contracts/utils/api-error.js'

export class CatalogueQuestionNotFound extends Schema.TaggedError<
  CatalogueQuestionNotFound,
  { readonly brand: unique symbol }
>()(
  'CatalogueQuestionNotFound',
  errorFields('catalogue_question_not_found'),
  NotFoundAnnotations(),
) {}

export class CatalogueDocumentMaterialNotFound extends Schema.TaggedError<
  CatalogueDocumentMaterialNotFound,
  { readonly brand: unique symbol }
>()(
  'CatalogueDocumentMaterialNotFound',
  errorFields('catalogue_document_material_not_found'),
  NotFoundAnnotations(),
) {}
