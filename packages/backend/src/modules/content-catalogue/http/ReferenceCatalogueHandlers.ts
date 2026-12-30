import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { CatalogueDocumentMaterialNotFound } from '@inzpro/api-contracts/modules/content-catalogue/errors'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapOffsetPage } from '~backend/runtime/database/OffsetPagination.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'
import { withContentAssetAddresses } from '~backend/runtime/storage/ContentAssetAddressesProjection.js'

import * as GetCatalogueDocumentFragmentQuery from '../application/reference/GetCatalogueDocumentFragmentQuery.js'
import * as GetCatalogueDocumentPdfQuery from '../application/reference/GetCatalogueDocumentPdfQuery.js'
import * as GetCatalogueDocumentSectionsQuery from '../application/reference/GetCatalogueDocumentSectionsQuery.js'
import * as ListContentDocumentsQuery from '../application/reference/ListContentDocumentsQuery.js'
import * as ListContentPathsQuery from '../application/reference/ListContentPathsQuery.js'
import * as SearchFragmentsQuery from '../application/reference/SearchFragmentsQuery.js'
import * as ReferenceCatalogueResponseMapper from './ReferenceCatalogueResponseMapper.js'

export const layer = HttpApiBuilder.group(ServerApi, 'ContentCatalogue', handlers =>
  handlers
    .handle('SearchDocumentUnits', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          SearchFragmentsQuery.execute({
            actorId: user.id,
            filter: { ...query, documentId: params.documentId },
          }),
        ),
        Effect.map(page =>
          mapOffsetPage(page, ({ address, editionId, snippet, approximate }) => ({
            address,
            editionId,
            snippet,
            approximate,
          })),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('ListContentDocuments', ({ query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          ListContentDocumentsQuery.execute({
            actorId: user.id,
            filter: query,
          }),
        ),
        Effect.map(page =>
          mapOffsetPage(page, ReferenceCatalogueResponseMapper.toContentDocumentResponse),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('GetCatalogueDocumentFragment', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          GetCatalogueDocumentFragmentQuery.execute({
            actorId: user.id,
            documentId: params.documentId,
            address: query.address,
            editionId: Option.none(),
          }),
        ),
        Effect.flatMap(
          withContentAssetAddresses(
            fragment => fragment.sections.flatMap(section => Option.toArray(section.content)),
            ReferenceCatalogueResponseMapper.toDocumentFragmentResponse,
          ),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          CatalogueDocumentMaterialNotFound: () =>
            Effect.fail(new CatalogueDocumentMaterialNotFound()),
        }),
      ),
    )
    .handle('GetCatalogueDocumentSections', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          GetCatalogueDocumentSectionsQuery.execute({
            actorId: user.id,
            documentId: params.documentId,
          }),
        ),
        Effect.flatMap(
          withContentAssetAddresses(
            fragment => fragment.sections.flatMap(section => Option.toArray(section.content)),
            ReferenceCatalogueResponseMapper.toDocumentFragmentResponse,
          ),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          CatalogueDocumentMaterialNotFound: () =>
            Effect.fail(new CatalogueDocumentMaterialNotFound()),
        }),
      ),
    )
    .handle('GetCatalogueDocumentPdf', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          GetCatalogueDocumentPdfQuery.execute({
            actorId: user.id,
            documentId: params.documentId,
          }),
        ),
        Effect.map(url => ({ url })),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          CatalogueDocumentMaterialNotFound: () =>
            Effect.fail(new CatalogueDocumentMaterialNotFound()),
        }),
      ),
    )
    .handle('ListContentPaths', ({ query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => ListContentPathsQuery.execute({ actorId: user.id, filter: query })),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    ),
)
