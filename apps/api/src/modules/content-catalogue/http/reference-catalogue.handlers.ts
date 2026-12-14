import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect, Layer, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapOffsetPage } from '~api/lib/offset-pagination.js'
import { accountReadLimit, limitByUser } from '~api/lib/rate-limit.js'
import { withContentAssetAddresses } from '~api/modules/learning-content/application/content-asset-addresses.service.js'
import { failDocumentPdfSigning } from '~api/modules/learning-content/http/errors.js'
import { ContentAssetReaderLive } from '~api/modules/learning-content/infrastructure/content-asset.reader.postgres.js'
import { failStaffRead, staffPermissionRequired } from '~api/modules/staff/http/errors.js'
import { StaffReaderLive } from '~api/modules/staff/infrastructure/staff.reader.postgres.js'

import {
  getDocumentFragment,
  getDocumentPdfAddress,
  getDocumentSections,
  listContentDocuments,
  listContentPaths,
} from '../application/reference-catalogue.query.js'
import { ReferenceCatalogueReaderLive } from '../infrastructure/reference-catalogue.reader.postgres.js'
import { catalogueDocumentMaterialNotFound, failContentCatalogueRead } from './errors.js'
import { toContentDocumentDto, toDocumentFragmentDto } from './reference-catalogue.mappers.js'

export const ContentCatalogueLive = HttpApiBuilder.group(Api, 'ContentCatalogue', handlers =>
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

export const ContentCatalogueRequestServices = Layer.mergeAll(
  ReferenceCatalogueReaderLive,
  ContentAssetReaderLive,
  StaffReaderLive,
)
