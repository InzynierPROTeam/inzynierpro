import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import {
  EliBuildNotFound,
  ReferenceDocumentNotFound,
  RelocationRefused,
  SourceConflict,
  UnitRelocationRecorded,
} from '@inzpro/api-contracts/modules/learning-content/errors'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapOffsetPage } from '~backend/runtime/database/OffsetPagination.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'
import { withContentAssetAddresses } from '~backend/runtime/storage/ContentAssetAddressesProjection.js'

import * as CreateDocumentCommand from '../application/documents/CreateDocumentCommand.js'
import * as EditDocumentCommand from '../application/documents/EditDocumentCommand.js'
import * as GetDocumentQuery from '../application/documents/GetDocumentQuery.js'
import * as ListDocumentsQuery from '../application/documents/ListDocumentsQuery.js'
import * as ChangeEditionSharingCommand from '../application/editions/ChangeEditionSharingCommand.js'
import * as CreateEditionCommand from '../application/editions/CreateEditionCommand.js'
import * as EditEditionCommand from '../application/editions/EditEditionCommand.js'
import * as GetEditionQuery from '../application/editions/GetEditionQuery.js'
import * as GetEditionSectionsQuery from '../application/editions/GetEditionSectionsQuery.js'
import * as ListEditionsQuery from '../application/editions/ListEditionsQuery.js'
import * as ListRelocationsQuery from '../application/editions/ListRelocationsQuery.js'
import * as PublishEditionCommand from '../application/editions/PublishEditionCommand.js'
import * as RecordRelocationCommand from '../application/editions/RecordRelocationCommand.js'
import * as RemoveUnitCommand from '../application/editions/RemoveUnitCommand.js'
import * as SaveUnitCommand from '../application/editions/SaveUnitCommand.js'
import * as GetEliBuildQuery from '../application/eli-import/GetEliBuildQuery.js'
import * as StartEliBuildCommand from '../application/eli-import/StartEliBuildCommand.js'
import * as AdminSourceRequestMapper from './AdminSourceRequestMapper.js'
import * as AdminSourceResponseMapper from './AdminSourceResponseMapper.js'

const toSignedEditionTreeResponse = withContentAssetAddresses(
  (tree: Effect.Success<ReturnType<typeof GetEditionSectionsQuery.execute>>) =>
    tree.sections.flatMap(section => Option.toArray(section.content)),
  AdminSourceResponseMapper.toEditionTreeResponse,
)

export const layer = HttpApiBuilder.group(ServerApi, 'AdminSources', handlers =>
  handlers
    .handle('StartEliBuild', ({ payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          StartEliBuildCommand.execute({
            actorId: user.id,
            identifier: payload.identifier,
            amendments: Option.fromUndefinedOr(payload.amendments),
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('GetEliBuild', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          GetEliBuildQuery.execute({ actorId: user.id, buildId: params.buildId }),
        ),
        Effect.map(AdminSourceResponseMapper.toEliBuildResponse),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          EliBuildNotFound: () => Effect.fail(new EliBuildNotFound()),
        }),
      ),
    )
    .handle('ListDocuments', ({ query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          ListDocumentsQuery.execute({
            actorId: user.id,
            page: query,
            search: Option.fromUndefinedOr(query.search?.trim() || undefined),
          }),
        ),
        Effect.map(page => mapOffsetPage(page, AdminSourceResponseMapper.toDocumentResponse)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('GetDocument', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          GetDocumentQuery.execute({ actorId: user.id, documentId: params.documentId }),
        ),
        Effect.map(AdminSourceResponseMapper.toDocumentResponse),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ReferenceDocumentNotFound: () => Effect.fail(new ReferenceDocumentNotFound()),
        }),
      ),
    )
    .handle('CreateDocument', ({ payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          CreateDocumentCommand.execute({
            actorId: user.id,
            document: AdminSourceRequestMapper.toDocumentDetails(payload),
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          SourceConflict: () => Effect.fail(new SourceConflict()),
        }),
      ),
    )
    .handle('EditDocument', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          EditDocumentCommand.execute({
            actorId: user.id,
            documentId: params.documentId,
            document: AdminSourceRequestMapper.toDocumentDetails(payload),
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          SourceConflict: () => Effect.fail(new SourceConflict()),
          ReferenceDocumentNotFound: () => Effect.fail(new ReferenceDocumentNotFound()),
        }),
      ),
    )
    .handle('ListRelocations', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          ListRelocationsQuery.execute({
            actorId: user.id,
            editionId: params.editionId,
            page: query,
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ReferenceDocumentNotFound: () => Effect.fail(new ReferenceDocumentNotFound()),
        }),
      ),
    )
    .handle('ListEditions', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          ListEditionsQuery.execute({
            actorId: user.id,
            documentId: params.documentId,
            page: query,
          }),
        ),
        Effect.map(page => mapOffsetPage(page, AdminSourceResponseMapper.toEditionSummaryResponse)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ReferenceDocumentNotFound: () => Effect.fail(new ReferenceDocumentNotFound()),
        }),
      ),
    )
    .handle('GetEdition', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          GetEditionQuery.execute({ actorId: user.id, editionId: params.editionId }),
        ),
        Effect.map(AdminSourceResponseMapper.toEditionResponse),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ReferenceDocumentNotFound: () => Effect.fail(new ReferenceDocumentNotFound()),
        }),
      ),
    )
    .handle('GetEditionSections', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          GetEditionSectionsQuery.execute({ actorId: user.id, editionId: params.editionId }),
        ),
        Effect.flatMap(toSignedEditionTreeResponse),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ReferenceDocumentNotFound: () => Effect.fail(new ReferenceDocumentNotFound()),
        }),
      ),
    )
    .handle('CreateEdition', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          CreateEditionCommand.execute({
            actorId: user.id,
            documentId: params.documentId,
            edition: AdminSourceRequestMapper.toEditionDetails(payload),
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ReferenceDocumentNotFound: () => Effect.fail(new ReferenceDocumentNotFound()),
          SourceConflict: () => Effect.fail(new SourceConflict()),
        }),
      ),
    )
    .handle('EditEdition', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          EditEditionCommand.execute({
            actorId: user.id,
            editionId: params.editionId,
            edition: AdminSourceRequestMapper.toEditionDetails(payload),
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ReferenceDocumentNotFound: () => Effect.fail(new ReferenceDocumentNotFound()),
          SourceConflict: () => Effect.fail(new SourceConflict()),
        }),
      ),
    )
    .handle('SaveUnit', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          SaveUnitCommand.execute({
            actorId: user.id,
            editionId: params.editionId,
            ...AdminSourceRequestMapper.toUnitEdit(payload),
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ReferenceDocumentNotFound: () => Effect.fail(new ReferenceDocumentNotFound()),
          SourceConflict: () => Effect.fail(new SourceConflict()),
          UnitRelocationRecorded: () => Effect.fail(new UnitRelocationRecorded()),
        }),
      ),
    )
    .handle('RemoveUnit', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          RemoveUnitCommand.execute({
            actorId: user.id,
            editionId: params.editionId,
            address: payload.address,
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ReferenceDocumentNotFound: () => Effect.fail(new ReferenceDocumentNotFound()),
          SourceConflict: () => Effect.fail(new SourceConflict()),
          UnitRelocationRecorded: () => Effect.fail(new UnitRelocationRecorded()),
        }),
      ),
    )
    .handle('RecordRelocation', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          RecordRelocationCommand.execute({
            actorId: user.id,
            editionId: params.editionId,
            relocation: payload,
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ReferenceDocumentNotFound: () => Effect.fail(new ReferenceDocumentNotFound()),
          SourceConflict: () => Effect.fail(new SourceConflict()),
          RelocationRefused: ({ reason }) => Effect.fail(new RelocationRefused({ reason })),
        }),
      ),
    )
    .handle('PublishEdition', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          PublishEditionCommand.execute({ actorId: user.id, editionId: params.editionId }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ReferenceDocumentNotFound: () => Effect.fail(new ReferenceDocumentNotFound()),
          SourceConflict: () => Effect.fail(new SourceConflict()),
        }),
      ),
    )
    .handle('ChangeEditionSharing', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          ChangeEditionSharingCommand.execute({
            actorId: user.id,
            editionId: params.editionId,
            sharing: payload,
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ReferenceDocumentNotFound: () => Effect.fail(new ReferenceDocumentNotFound()),
          SourceConflict: () => Effect.fail(new SourceConflict()),
        }),
      ),
    ),
)
