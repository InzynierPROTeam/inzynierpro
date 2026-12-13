import { CatalogueQuestionNotFound } from '@inzpro/api-contracts/modules/content-catalogue/errors'
import { Effect } from 'effect'
import { logAndFailInternalServerError } from '~api/lib/internal-server-error.js'

export const catalogueQuestionNotFound = Effect.fail(
  new CatalogueQuestionNotFound({
    type: 'catalogue_question_not_found',
    message: 'This question or revision does not exist.',
  }),
)

export const failContentCatalogueRead = logAndFailInternalServerError(
  'Could not read the content catalogue.',
)
