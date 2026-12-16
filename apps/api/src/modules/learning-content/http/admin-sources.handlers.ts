import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { pdfMediaType } from '@inzpro/domain/modules/learning-content/content-asset'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapOffsetPage } from '~api/lib/offset-pagination.js'
import { accountWriteLimit, accountReadLimit, limitByUser } from '~api/lib/rate-limit.js'
import { failTransaction } from '~api/lib/transaction.js'
import { failBackgroundJobsRead } from '~api/modules/background-jobs/http/errors.js'
import {
  failStaffRead,
  failStaffWrite,
  staffPermissionRequired,
} from '~api/modules/staff/http/errors.js'

import { confirmSourcePdf } from '../application/confirm-content-upload.command.js'
import { withContentAssetAddresses } from '../application/content-asset-addresses.projection.js'
import { getEliBuild } from '../application/eli-build.query.js'
import { requestContentUpload } from '../application/request-content-upload.command.js'
import { createDocument, editDocument } from '../application/source-document.command.js'
import { listDocuments, getDocument } from '../application/source-document.query.js'
import {
  createEdition,
  editEdition,
  saveUnit,
  removeUnit,
  recordRelocation,
  publishEdition,
  setCurrentEdition,
  changeEditionSharing,
} from '../application/source-edition.command.js'
import {
  getEdition,
  getEditionSections,
  listEditions,
  listRelocations,
} from '../application/source-edition.query.js'
import { startEliBuild } from '../application/start-eli-build.command.js'
import {
  contentUploadNotFound,
  contentUploadRejected,
  failContentUploadRead,
  failContentUploadStorage,
  failContentUploadWrite,
} from './content-assets.errors.js'
import { failDocumentPdfSigning } from './errors.js'
import {
  sourceConflict,
  eliBuildNotFound,
  failSourceWrite,
  failLearningContentRead,
  referenceDocumentNotFound,
} from './errors.js'
import { toEliBuildDto, toContentUploadDto } from './mappers.js'
import {
  toUnitEdit,
  toEditionTreeDto,
  toEditionDetails,
  toEditionDto,
  toEditionSummary,
} from './mappers.js'
import { toDocumentDetails, toSourceDocumentDto } from './mappers.js'

export const layer = HttpApiBuilder.group(Api, 'AdminSources', handlers =>
  handlers
    .handle('StartEliBuild', ({ payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => startEliBuild(user.id, payload.identifier, payload.amendments)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          BackgroundJobsReadError: failBackgroundJobsRead,
          StaffWriteError: failStaffWrite,
          LearningContentReadError: failLearningContentRead,
          LearningContentWriteError: failSourceWrite,
          TransactionError: failTransaction,
        }),
      ),
    )
    .handle('GetEliBuild', ({ params }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => getEliBuild(user.id, params.buildId)),
        Effect.map(toEliBuildDto),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          BackgroundJobsReadError: failBackgroundJobsRead,
          LearningContentReadError: failLearningContentRead,
          UnknownEliBuild: () => eliBuildNotFound,
        }),
      ),
    )
    .handle('RequestSourcePdf', ({ payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user =>
          requestContentUpload(user.id, { ...payload, mediaType: pdfMediaType }),
        ),
        Effect.map(toContentUploadDto),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          StaffWriteError: failStaffWrite,
          TransactionError: failTransaction,
          LearningContentWriteError: failContentUploadWrite,
          FileStorageError: failContentUploadStorage,
        }),
      ),
    )
    .handle('ConfirmSourcePdf', ({ params }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => confirmSourcePdf(user.id, params.assetId)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          StaffWriteError: failStaffWrite,
          ContentUploadMissing: () => contentUploadNotFound,
          ContentUploadRejected: ({ reason }) => contentUploadRejected(reason),
          LearningContentReadError: failContentUploadRead,
          LearningContentWriteError: failContentUploadWrite,
          FileStorageError: failContentUploadStorage,
          TransactionError: failTransaction,
        }),
      ),
    )
    .handle('ListRelocations', ({ params, query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listRelocations(user.id, params.editionId, query)),

        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          LearningContentReadError: failLearningContentRead,
          UnknownReferenceDocument: () => referenceDocumentNotFound,
        }),
      ),
    )
    .handle('ListEditions', ({ params, query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listEditions(user.id, params.documentId, query)),
        Effect.map(page => mapOffsetPage(page, toEditionSummary)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          LearningContentReadError: failLearningContentRead,
          UnknownReferenceDocument: () => referenceDocumentNotFound,
        }),
      ),
    )
    .handle('GetEdition', ({ params }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => getEdition(user.id, params.editionId)),
        Effect.map(toEditionDto),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          LearningContentReadError: failLearningContentRead,
          UnknownReferenceDocument: () => referenceDocumentNotFound,
          FileStorageError: failDocumentPdfSigning,
        }),
      ),
    )
    .handle('GetEditionSections', ({ params }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => getEditionSections(user.id, params.editionId)),
        Effect.flatMap(
          withContentAssetAddresses(
            (tree: Effect.Success<ReturnType<typeof getEditionSections>>) =>
              tree.sections.flatMap(section => Option.toArray(section.content)),
            toEditionTreeDto,
          ),
        ),

        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          LearningContentReadError: failLearningContentRead,
          UnknownReferenceDocument: () => referenceDocumentNotFound,
        }),
      ),
    )
    .handle('CreateEdition', ({ params, payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user =>
          createEdition(user.id, params.documentId, toEditionDetails(payload)),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          LearningContentReadError: failLearningContentRead,
          UnknownReferenceDocument: () => referenceDocumentNotFound,
          StaffWriteError: failStaffWrite,
          TransactionError: failTransaction,
          LearningContentWriteError: failSourceWrite,
          SourceConflict: () => sourceConflict,
        }),
      ),
    )
    .handle('EditEdition', ({ params, payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => editEdition(user.id, params.editionId, toEditionDetails(payload))),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          LearningContentReadError: failLearningContentRead,
          UnknownReferenceDocument: () => referenceDocumentNotFound,
          StaffWriteError: failStaffWrite,
          TransactionError: failTransaction,
          LearningContentWriteError: failSourceWrite,
          SourceConflict: () => sourceConflict,
        }),
      ),
    )
    .handle('SaveUnit', ({ params, payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => saveUnit(user.id, params.editionId, toUnitEdit(payload))),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          LearningContentReadError: failLearningContentRead,
          UnknownReferenceDocument: () => referenceDocumentNotFound,
          StaffWriteError: failStaffWrite,
          TransactionError: failTransaction,
          LearningContentWriteError: failSourceWrite,
          SourceConflict: () => sourceConflict,
        }),
      ),
    )
    .handle('RemoveUnit', ({ params, payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => removeUnit(user.id, params.editionId, payload)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          LearningContentReadError: failLearningContentRead,
          UnknownReferenceDocument: () => referenceDocumentNotFound,
          StaffWriteError: failStaffWrite,
          TransactionError: failTransaction,
          LearningContentWriteError: failSourceWrite,
          SourceConflict: () => sourceConflict,
        }),
      ),
    )
    .handle('RecordRelocation', ({ params, payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => recordRelocation(user.id, params.editionId, payload)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          LearningContentReadError: failLearningContentRead,
          UnknownReferenceDocument: () => referenceDocumentNotFound,
          StaffWriteError: failStaffWrite,
          TransactionError: failTransaction,
          LearningContentWriteError: failSourceWrite,
          SourceConflict: () => sourceConflict,
        }),
      ),
    )
    .handle('PublishEdition', ({ params }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => publishEdition(user.id, params.editionId)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          LearningContentReadError: failLearningContentRead,
          UnknownReferenceDocument: () => referenceDocumentNotFound,
          StaffWriteError: failStaffWrite,
          TransactionError: failTransaction,
          LearningContentWriteError: failSourceWrite,
          SourceConflict: () => sourceConflict,
        }),
      ),
    )
    .handle('SetCurrentEdition', ({ params }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => setCurrentEdition(user.id, params.editionId)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          LearningContentReadError: failLearningContentRead,
          UnknownReferenceDocument: () => referenceDocumentNotFound,
          StaffWriteError: failStaffWrite,
          TransactionError: failTransaction,
          LearningContentWriteError: failSourceWrite,
          SourceConflict: () => sourceConflict,
        }),
      ),
    )
    .handle('ChangeEditionSharing', ({ params, payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => changeEditionSharing(user.id, params.editionId, payload)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          LearningContentReadError: failLearningContentRead,
          UnknownReferenceDocument: () => referenceDocumentNotFound,
          StaffWriteError: failStaffWrite,
          TransactionError: failTransaction,
          LearningContentWriteError: failSourceWrite,
          SourceConflict: () => sourceConflict,
        }),
      ),
    )
    .handle('ListDocuments', ({ query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listDocuments(user.id, query)),
        Effect.map(page => mapOffsetPage(page, toSourceDocumentDto)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          LearningContentReadError: failLearningContentRead,
        }),
      ),
    )
    .handle('GetDocument', ({ params }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => getDocument(user.id, params.documentId)),
        Effect.map(toSourceDocumentDto),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          LearningContentReadError: failLearningContentRead,
          UnknownReferenceDocument: () => referenceDocumentNotFound,
        }),
      ),
    )
    .handle('CreateDocument', ({ payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => createDocument(user.id, toDocumentDetails(payload))),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          StaffWriteError: failStaffWrite,
          TransactionError: failTransaction,
          LearningContentReadError: failLearningContentRead,
          LearningContentWriteError: failSourceWrite,
          SourceConflict: () => sourceConflict,
        }),
      ),
    )
    .handle('EditDocument', ({ params, payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user =>
          editDocument(user.id, params.documentId, toDocumentDetails(payload)),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          StaffWriteError: failStaffWrite,
          TransactionError: failTransaction,
          LearningContentReadError: failLearningContentRead,
          LearningContentWriteError: failSourceWrite,
          SourceConflict: () => sourceConflict,
          UnknownReferenceDocument: () => referenceDocumentNotFound,
        }),
      ),
    ),
)
