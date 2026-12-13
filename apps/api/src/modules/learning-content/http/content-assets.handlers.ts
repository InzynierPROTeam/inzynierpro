import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect, Layer } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { accountWriteLimit, limitByUser } from '~api/lib/rate-limit.js'
import { failTransaction, TransactionLive } from '~api/lib/transaction.js'
import { confirmContentUpload } from '~api/modules/learning-content/application/confirm-content-upload.command.js'
import { requestContentUpload } from '~api/modules/learning-content/application/request-content-upload.command.js'
import { ContentAssetReaderLive } from '~api/modules/learning-content/infrastructure/content-asset.reader.postgres.js'
import { ContentUploadReaderLive } from '~api/modules/learning-content/infrastructure/content-upload.reader.postgres.js'
import { ContentUploadRepositoryLive } from '~api/modules/learning-content/infrastructure/content-upload.repository.postgres.js'
import { LearningContentRepositoryLive } from '~api/modules/learning-content/infrastructure/learning-content.repository.postgres.js'
import {
  failStaffWrite,
  failStaffRead,
  staffPermissionRequired,
} from '~api/modules/staff/http/errors.js'
import { StaffReaderLive } from '~api/modules/staff/infrastructure/staff.reader.postgres.js'
import { StaffRepositoryLive } from '~api/modules/staff/infrastructure/staff.repository.postgres.js'

import {
  contentUploadNotFound,
  contentUploadRejected,
  failContentUploadRead,
  failContentUploadStorage,
  failContentUploadWrite,
} from './content-assets.errors.js'
import { toContentUploadDto } from './mappers.js'

export const ContentAssetsLive = HttpApiBuilder.group(Api, 'ContentAssets', handlers =>
  handlers
    .handle('RequestContentUpload', ({ payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => requestContentUpload(user.id, payload)),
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
    .handle('ConfirmContentUpload', ({ params }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => confirmContentUpload(user.id, params.assetId)),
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
    ),
)

export const ContentAssetsRequestServices = Layer.mergeAll(
  ContentAssetReaderLive,
  ContentUploadReaderLive,
  ContentUploadRepositoryLive,
  LearningContentRepositoryLive,
  StaffReaderLive,
  StaffRepositoryLive,
  TransactionLive,
)
