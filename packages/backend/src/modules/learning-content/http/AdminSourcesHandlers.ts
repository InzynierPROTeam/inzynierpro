import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { pdfMediaType } from '@inzpro/domain/modules/learning-content/content-asset'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapOffsetPage } from '~backend/database/OffsetPagination.js'
import { failTransaction } from '~backend/database/Transaction.js'
import { failBackgroundJobsRead } from '~backend/modules/background-jobs/http/Errors.js'
import {
  failStaffRead,
  failStaffWrite,
  staffPermissionRequired,
} from '~backend/modules/staff/http/Errors.js'
import {
  accountWriteLimit,
  accountReadLimit,
  limitByUser,
} from '~backend/runtime/http/RateLimit.js'

import { confirmSourcePdf } from '../application/ConfirmContentUploadCommand.js'
import { withContentAssetAddresses } from '../application/ContentAssetAddressesProjection.js'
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
import {
  contentUploadNotFound,
  contentUploadRejected,
  failContentUploadRead,
  failContentUploadStorage,
  failContentUploadWrite,
} from './ContentAssetsErrors.js'
import { failDocumentPdfSigning } from './Errors.js'
import {
  sourceConflict,
  eliBuildNotFound,
  failSourceWrite,
  failLearningContentRead,
  referenceDocumentNotFound,
} from './Errors.js'
import { toEliBuildDto, toContentUploadDto } from './Mappers.js'
import {
  toUnitEdit,
  toEditionTreeDto,
  toEditionDetails,
  toEditionDto,
  toEditionSummary,
} from './Mappers.js'
import { toDocumentDetails, toSourceDocumentDto } from './Mappers.js'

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
