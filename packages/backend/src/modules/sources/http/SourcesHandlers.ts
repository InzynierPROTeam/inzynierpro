import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import {
  DocumentDownloadNotAllowed,
  ReferenceDocumentNotFound,
} from '@inzpro/api-contracts/modules/learning-content/errors'
import { PathAccessDenied } from '@inzpro/api-contracts/modules/preparation/errors'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapCursorPage } from '~backend/runtime/database/CursorPagination.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'
import { withContentAssetAddresses } from '~backend/runtime/storage/ContentAssetAddressesProjection.js'

import * as GetDocumentPdfDownloadQuery from '../application/reading/GetDocumentPdfDownloadQuery.js'
import * as GetDocumentPdfQuery from '../application/reading/GetDocumentPdfQuery.js'
import * as GetDocumentSectionsQuery from '../application/reading/GetDocumentSectionsQuery.js'
import * as GetPathDocumentQuery from '../application/reading/GetPathDocumentQuery.js'
import * as GetPathScopeQuery from '../application/reading/GetPathScopeQuery.js'
import * as ListPackageCandidatesQuery from '../application/reading/ListPackageCandidatesQuery.js'
import * as ListPathDocumentsQuery from '../application/reading/ListPathDocumentsQuery.js'
import type { DocumentSection } from '../domain/ReferenceDocumentModel.js'
import * as ReferenceDocumentResponseMapper from './ReferenceDocumentResponseMapper.js'
import * as SharedSectionResponseMapper from './SharedSectionResponseMapper.js'

const toSignedSectionsResponse = withContentAssetAddresses(
  (sections: ReadonlyArray<DocumentSection>) =>
    sections.flatMap(section => Option.toArray(section.content)),
  SharedSectionResponseMapper.toResponses,
)

export const layer = HttpApiBuilder.group(ServerApi, 'Sources', handlers =>
  handlers
    .handle('GetPathScope', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          GetPathScopeQuery.execute({ userId: user.id, pathId: params.qualificationPathId }),
        ),
        Effect.map(({ acts, standards }) => ({
          acts: Option.getOrNull(acts),
          standards: Option.getOrNull(standards),
        })),
        Effect.catchTags({
          PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
        }),
      ),
    )
    .handle('GetReferenceDocuments', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          ListPathDocumentsQuery.execute({
            userId: user.id,
            pathId: params.qualificationPathId,
            page: query,
          }),
        ),
        Effect.map(page => mapCursorPage(page, ReferenceDocumentResponseMapper.toSummaryResponse)),
        Effect.catchTags({
          PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
          InvalidCursor: () => invalidCursor,
        }),
      ),
    )
    .handle('GetReferenceDocument', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          GetPathDocumentQuery.execute({
            userId: user.id,
            pathId: params.qualificationPathId,
            code: params.code,
            editionId: Option.fromUndefinedOr(query.editionId),
          }),
        ),
        Effect.map(document => ({
          document: ReferenceDocumentResponseMapper.toResponse(document),
        })),
        Effect.catchTags({
          PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
          ReferenceDocumentNotFound: () => Effect.fail(new ReferenceDocumentNotFound()),
        }),
      ),
    )
    .handle('GetDocumentSections', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          GetDocumentSectionsQuery.execute({
            userId: user.id,
            pathId: params.qualificationPathId,
            code: params.code,
            editionId: Option.fromUndefinedOr(query.editionId),
          }),
        ),
        Effect.flatMap(toSignedSectionsResponse),
        Effect.map(sections => ({ sections })),
        Effect.catchTags({
          PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
          ReferenceDocumentNotFound: () => Effect.fail(new ReferenceDocumentNotFound()),
          ReferenceDocumentTextUnavailable: () => Effect.fail(new ReferenceDocumentNotFound()),
        }),
      ),
    )
    .handle('GetDocumentPdf', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          GetDocumentPdfQuery.execute({
            userId: user.id,
            pathId: params.qualificationPathId,
            code: params.code,
            editionId: Option.fromUndefinedOr(query.editionId),
          }),
        ),
        Effect.map(url => ({ url })),
        Effect.catchTags({
          PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
          ReferenceDocumentNotFound: () => Effect.fail(new ReferenceDocumentNotFound()),
          ReferenceDocumentPdfUnavailable: () => Effect.fail(new ReferenceDocumentNotFound()),
        }),
      ),
    )
    .handle('GetDocumentPdfDownload', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          GetDocumentPdfDownloadQuery.execute({
            userId: user.id,
            pathId: params.qualificationPathId,
            code: params.code,
            editionId: Option.fromUndefinedOr(query.editionId),
          }),
        ),
        Effect.catchTags({
          PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
          ReferenceDocumentNotFound: () => Effect.fail(new ReferenceDocumentNotFound()),
          ReferenceDocumentPdfUnavailable: () => Effect.fail(new ReferenceDocumentNotFound()),
          DocumentDownloadNotAllowed: () => Effect.fail(new DocumentDownloadNotAllowed()),
        }),
      ),
    )
    .handle('GetDocumentPackageCandidates', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          ListPackageCandidatesQuery.execute({
            userId: user.id,
            pathId: params.qualificationPathId,
          }),
        ),
        Effect.map(documents => ({
          documents: documents.map(ReferenceDocumentResponseMapper.toPackageCandidateResponse),
        })),
        Effect.catchTags({ PathPermissionDenied: () => Effect.fail(new PathAccessDenied()) }),
      ),
    ),
)
