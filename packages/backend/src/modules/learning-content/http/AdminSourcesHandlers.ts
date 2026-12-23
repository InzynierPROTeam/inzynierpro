import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { pdfMediaType } from '@inzpro/domain/modules/learning-content/content-asset'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapOffsetPage } from '~backend/database/OffsetPagination.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'
import { withContentAssetAddresses } from '~backend/runtime/storage/ContentAssetAddressesProjection.js'

import { confirmSourcePdf } from '../application/ConfirmContentUploadCommand.js'
import { getEliBuild } from '../application/EliBuildQuery.js'
import { requestContentUpload } from '../application/RequestContentUploadCommand.js'
import { createDocument, editDocument } from '../application/SourceDocumentCommand.js'
import { listDocuments, getDocument } from '../application/SourceDocumentQuery.js'
import {
  createEdition,
  editEdition,
  saveUnit,
  removeUnit,
  recordRelocation,
  publishEdition,
  changeEditionSharing,
} from '../application/SourceEditionCommand.js'
import {
  getEdition,
  getEditionSections,
  listEditions,
  listRelocations,
} from '../application/SourceEditionQuery.js'
import { startEliBuild } from '../application/StartEliBuildCommand.js'
import { contentUploadNotFound, contentUploadRejected } from './ContentAssetsErrors.js'
import { sourceConflict, eliBuildNotFound, referenceDocumentNotFound } from './Errors.js'
import { toEliBuildDto, toContentUploadDto } from './Mappers.js'
import {
  toUnitEdit,
  toEditionTreeDto,
  toEditionDetails,
  toEditionDto,
  toEditionSummary,
} from './Mappers.js'
import { toDocumentDetails, toSourceDocumentDto } from './Mappers.js'

export const layer = HttpApiBuilder.group(ServerApi, 'AdminSources', handlers =>
  handlers
    .handle('StartEliBuild', ({ payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => startEliBuild(user.id, payload.identifier, payload.amendments)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('GetEliBuild', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => getEliBuild(user.id, params.buildId)),
        Effect.map(toEliBuildDto),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          UnknownEliBuild: () => eliBuildNotFound,
        }),
      ),
    )
    .handle('RequestSourcePdf', ({ payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          requestContentUpload(user.id, { ...payload, mediaType: pdfMediaType }),
        ),
        Effect.map(toContentUploadDto),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('ConfirmSourcePdf', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => confirmSourcePdf(user.id, params.assetId)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ContentUploadMissing: () => contentUploadNotFound,
          ContentUploadRejected: ({ reason }) => contentUploadRejected(reason),
        }),
      ),
    )
    .handle('ListRelocations', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => listRelocations(user.id, params.editionId, query)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          UnknownReferenceDocument: () => referenceDocumentNotFound,
        }),
      ),
    )
    .handle('ListEditions', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => listEditions(user.id, params.documentId, query)),
        Effect.map(page => mapOffsetPage(page, toEditionSummary)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          UnknownReferenceDocument: () => referenceDocumentNotFound,
        }),
      ),
    )
    .handle('GetEdition', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => getEdition(user.id, params.editionId)),
        Effect.map(toEditionDto),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          UnknownReferenceDocument: () => referenceDocumentNotFound,
        }),
      ),
    )
    .handle('GetEditionSections', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => getEditionSections(user.id, params.editionId)),
        Effect.flatMap(
          withContentAssetAddresses(
            (tree: Effect.Success<ReturnType<typeof getEditionSections>>) =>
              tree.sections.flatMap(section => Option.toArray(section.content)),
            toEditionTreeDto,
          ),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          UnknownReferenceDocument: () => referenceDocumentNotFound,
        }),
      ),
    )
    .handle('CreateEdition', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          createEdition(user.id, params.documentId, toEditionDetails(payload)),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          UnknownReferenceDocument: () => referenceDocumentNotFound,
          SourceConflict: () => sourceConflict,
        }),
      ),
    )
    .handle('EditEdition', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => editEdition(user.id, params.editionId, toEditionDetails(payload))),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          UnknownReferenceDocument: () => referenceDocumentNotFound,
          SourceConflict: () => sourceConflict,
        }),
      ),
    )
    .handle('SaveUnit', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => saveUnit(user.id, params.editionId, toUnitEdit(payload))),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          UnknownReferenceDocument: () => referenceDocumentNotFound,
          SourceConflict: () => sourceConflict,
        }),
      ),
    )
    .handle('RemoveUnit', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => removeUnit(user.id, params.editionId, payload)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          UnknownReferenceDocument: () => referenceDocumentNotFound,
          SourceConflict: () => sourceConflict,
        }),
      ),
    )
    .handle('RecordRelocation', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => recordRelocation(user.id, params.editionId, payload)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          UnknownReferenceDocument: () => referenceDocumentNotFound,
          SourceConflict: () => sourceConflict,
        }),
      ),
    )
    .handle('PublishEdition', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => publishEdition(user.id, params.editionId)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          UnknownReferenceDocument: () => referenceDocumentNotFound,
          SourceConflict: () => sourceConflict,
        }),
      ),
    )
    .handle('ChangeEditionSharing', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => changeEditionSharing(user.id, params.editionId, payload)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          UnknownReferenceDocument: () => referenceDocumentNotFound,
          SourceConflict: () => sourceConflict,
        }),
      ),
    )
    .handle('ListDocuments', ({ query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => listDocuments(user.id, query)),
        Effect.map(page => mapOffsetPage(page, toSourceDocumentDto)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('GetDocument', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => getDocument(user.id, params.documentId)),
        Effect.map(toSourceDocumentDto),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          UnknownReferenceDocument: () => referenceDocumentNotFound,
        }),
      ),
    )
    .handle('CreateDocument', ({ payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => createDocument(user.id, toDocumentDetails(payload))),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          SourceConflict: () => sourceConflict,
        }),
      ),
    )
    .handle('EditDocument', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          editDocument(user.id, params.documentId, toDocumentDetails(payload)),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          SourceConflict: () => sourceConflict,
          UnknownReferenceDocument: () => referenceDocumentNotFound,
        }),
      ),
    ),
)
