import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapOffsetPage } from '~backend/database/OffsetPagination.js'
import { withContentAssetAddresses } from '~backend/modules/learning-content/application/ContentAssetAddressesProjection.js'
import { failDocumentPdfSigning } from '~backend/modules/learning-content/http/Errors.js'
import { failStaffRead, staffPermissionRequired } from '~backend/modules/staff/http/Errors.js'
import { accountReadLimit, limitByUser } from '~backend/runtime/http/RateLimit.js'

import {
  getDocumentFragment,
  getDocumentPdfAddress,
  getDocumentSections,
  listContentDocuments,
  listContentPaths,
} from '../application/ReferenceCatalogueQuery.js'
import { catalogueDocumentMaterialNotFound, failContentCatalogueRead } from './Errors.js'
import { toContentDocumentDto, toDocumentFragmentDto } from './ReferenceCatalogueMappers.js'

export const layer = HttpApiBuilder.group(Api, 'ContentCatalogue', handlers =>
  handlers
    .handle('ListContentDocuments', ({ query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listContentDocuments(user.id, query)),
        Effect.map(page => mapOffsetPage(page, toContentDocumentDto)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          ContentCatalogueReadError: failContentCatalogueRead,
        }),
      ),
    )
    .handle('GetCatalogueDocumentFragment', ({ params, query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => getDocumentFragment(user.id, params.documentId, query.address)),
        Effect.flatMap(
          withContentAssetAddresses(
            fragment => fragment.sections.flatMap(section => Option.toArray(section.content)),
            toDocumentFragmentDto,
          ),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          ContentCatalogueReadError: failContentCatalogueRead,
          UnknownDocumentMaterial: () => catalogueDocumentMaterialNotFound,
        }),
      ),
    )
    .handle('GetCatalogueDocumentSections', ({ params }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => getDocumentSections(user.id, params.documentId)),
        Effect.flatMap(
          withContentAssetAddresses(
            fragment => fragment.sections.flatMap(section => Option.toArray(section.content)),
            toDocumentFragmentDto,
          ),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          ContentCatalogueReadError: failContentCatalogueRead,
          UnknownDocumentMaterial: () => catalogueDocumentMaterialNotFound,
        }),
      ),
    )
    .handle('GetCatalogueDocumentPdf', ({ params }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => getDocumentPdfAddress(user.id, params.documentId)),
        Effect.map(url => ({ url })),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          ContentCatalogueReadError: failContentCatalogueRead,
          FileStorageError: failDocumentPdfSigning,
          UnknownDocumentMaterial: () => catalogueDocumentMaterialNotFound,
        }),
      ),
    )
    .handle('ListContentPaths', ({ query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listContentPaths(user.id, query)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          ContentCatalogueReadError: failContentCatalogueRead,
        }),
      ),
    ),
)
