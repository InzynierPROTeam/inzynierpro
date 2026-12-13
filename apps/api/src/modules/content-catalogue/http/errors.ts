import {
  CatalogueDocumentMaterialNotFound,
  CatalogueQuestionNotFound,
} from '@inzpro/api-contracts/modules/content-catalogue/errors'
import { Effect } from 'effect'
import { logAndFailInternalServerError } from '~api/lib/internal-server-error.js'
import { failStaffRead, staffPermissionRequired } from '~api/modules/staff/http/errors.js'

export const catalogueQuestionNotFound = Effect.fail(
  new CatalogueQuestionNotFound({
    type: 'catalogue_question_not_found',
    message: 'This question or revision does not exist.',
  }),
)

export const catalogueDocumentMaterialNotFound = Effect.fail(
  new CatalogueDocumentMaterialNotFound({
    type: 'catalogue_document_material_not_found',
    message: 'The current edition of this document does not have this unit or a PDF.',
  }),
)

export const failContentCatalogueRead = logAndFailInternalServerError(
  'Could not read the content catalogue.',
)

export const catalogueReadFailures = {
  StaffPermissionMissing: () => staffPermissionRequired,
  StaffReadError: failStaffRead,
  ContentCatalogueReadError: failContentCatalogueRead,
}
