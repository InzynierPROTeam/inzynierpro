import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapOffsetPage } from '~backend/database/OffsetPagination.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'
import { withContentAssetAddresses } from '~backend/runtime/storage/ContentAssetAddressesProjection.js'

import {
  getDocumentFragment,
  getDocumentPdfAddress,
  getDocumentSections,
  listContentDocuments,
  listContentPaths,
} from '../application/ReferenceCatalogueQuery.js'
import { catalogueDocumentMaterialNotFound } from './Errors.js'
import { toContentDocumentDto, toDocumentFragmentDto } from './ReferenceCatalogueMappers.js'

export const layer = HttpApiBuilder.group(ServerApi, 'ContentCatalogue', handlers =>
  handlers
    .handle('ListContentDocuments', ({ query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => listContentDocuments(user.id, query)),
        Effect.map(page => mapOffsetPage(page, toContentDocumentDto)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('GetCatalogueDocumentFragment', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => getDocumentFragment(user.id, params.documentId, query.address)),
        Effect.flatMap(
          withContentAssetAddresses(
            fragment => fragment.sections.flatMap(section => Option.toArray(section.content)),
            toDocumentFragmentDto,
          ),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          UnknownDocumentMaterial: () => catalogueDocumentMaterialNotFound,
        }),
      ),
    )
    .handle('GetCatalogueDocumentSections', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => getDocumentSections(user.id, params.documentId)),
        Effect.flatMap(
          withContentAssetAddresses(
            fragment => fragment.sections.flatMap(section => Option.toArray(section.content)),
            toDocumentFragmentDto,
          ),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          UnknownDocumentMaterial: () => catalogueDocumentMaterialNotFound,
        }),
      ),
    )
    .handle('GetCatalogueDocumentPdf', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => getDocumentPdfAddress(user.id, params.documentId)),
        Effect.map(url => ({ url })),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          UnknownDocumentMaterial: () => catalogueDocumentMaterialNotFound,
        }),
      ),
    )
    .handle('ListContentPaths', ({ query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => listContentPaths(user.id, query)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    ),
)
