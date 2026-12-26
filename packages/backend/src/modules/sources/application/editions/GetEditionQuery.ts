import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { Effect, Option } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'
import { FileStorage, signedReadLifetime } from '~backend/runtime/storage/FileStorage.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'

import { ReferenceDocumentNotFound } from '../../domain/SourceErrors.js'
import { EliBuildReader } from '../ports/EliBuildReader.js'
import { ReferenceDocuments } from '../ReferenceDocuments.js'

type Input = {
  readonly actorId: UserId
  readonly editionId: DocumentEditionId
}

export const execute = Effect.fn('Sources.GetEditionQuery.execute')(function* (input: Input) {
  const staffAccess = yield* StaffAccess

  yield* staffAccess.require(input.actorId, sourcesManagePermission)

  const referenceDocuments = yield* ReferenceDocuments
  const edition = yield* referenceDocuments.requireEdition(input.editionId)
  const eliBuildReader = yield* EliBuildReader
  const storedFiles = yield* StoredFiles

  const [reviewBuildId, asset] = yield* Effect.all(
    [
      eliBuildReader.firstEditionBuild(input.editionId),
      Option.match(edition.pdfAssetId, {
        onSome: storedFiles.pdf,
        onNone: () => Effect.succeedNone,
      }),
    ],
    { concurrency: 'unbounded' },
  )

  if (Option.isNone(edition.pdfAssetId)) {
    return { edition, reviewBuildId, pdf: Option.none() }
  }

  if (Option.isNone(asset)) {
    return yield* new ReferenceDocumentNotFound()
  }

  const fileStorage = yield* FileStorage
  const url = yield* fileStorage.signedGetUrl(asset.value.storageKey, signedReadLifetime)

  return { edition, reviewBuildId, pdf: Option.some({ url, pageCount: asset.value.pageCount }) }
})
