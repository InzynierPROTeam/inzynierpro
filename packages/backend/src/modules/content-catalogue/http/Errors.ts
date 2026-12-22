import {
  CatalogueDocumentMaterialNotFound,
  CatalogueQuestionNotFound,
} from '@inzpro/api-contracts/modules/content-catalogue/errors'
import { Effect } from 'effect'

export const catalogueQuestionNotFound = Effect.fail(new CatalogueQuestionNotFound())

export const catalogueDocumentMaterialNotFound = Effect.fail(
  new CatalogueDocumentMaterialNotFound(),
)
