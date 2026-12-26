import { Schema } from 'effect'
import { NotFoundAnnotations, contractError } from '~api-contracts/utils/api-error.js'

export class CatalogueQuestionNotFound extends Schema.TaggedError<
  CatalogueQuestionNotFound,
  { readonly brand: unique symbol }
>()(
  'CatalogueQuestionNotFound',
  contractError('catalogue_question_not_found', 'This question or revision does not exist.'),
  NotFoundAnnotations(),
) {}

export class CatalogueDocumentMaterialNotFound extends Schema.TaggedError<
  CatalogueDocumentMaterialNotFound,
  { readonly brand: unique symbol }
>()(
  'CatalogueDocumentMaterialNotFound',
  contractError(
    'catalogue_document_material_not_found',
    'The current edition of this document does not have this unit or a PDF.',
  ),
  NotFoundAnnotations(),
) {}
