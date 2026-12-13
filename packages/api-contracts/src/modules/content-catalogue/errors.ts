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
