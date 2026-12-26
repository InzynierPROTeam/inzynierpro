import { expect } from '@effect/vitest'
import { sourcesManagePermission, type UserAccess } from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { Effect, Layer, Option, Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { FileUploads } from '~backend/runtime/storage/FileUploads.js'
import { PdfAsset } from '~backend/runtime/storage/StoredFileModel.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { overlap } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'
import { staffModule, staffVisitor } from '~backend/testing/StaffVisitors.js'

import * as ChangeEditionSharingCommand from '../application/editions/ChangeEditionSharingCommand.js'
import { EliImportStoring } from '../application/eli-import/EliImportStoring.js'
import { EditionRepository } from '../application/ports/EditionRepository.js'
import { EliBuildRepository } from '../application/ports/EliBuildRepository.js'
import { SourceConflict } from '../domain/SourceErrors.js'
import * as Sources from '../layers.js'
import { baseText, loadedBuild } from './EliSamples.js'
import * as SourceWorld from './SourceWorld.js'

const sourceModule = Layer.mergeAll(Sources.services, EliImportStoring.layer).pipe(
  Layer.provideMerge(staffModule),
  Layer.provideMerge(Sources.adapters),
  Layer.provideMerge(StoredFiles.layer),
  Layer.provide(Layer.mock(FileUploads, {})),
  Layer.provideMerge(SecureRandom.layerWebCrypto),
)

const managing: UserAccess = { role: staffRole, permissions: [sourcesManagePermission] }

const freshNumber = Effect.gen(function* () {
  const secureRandom = yield* SecureRandom.SecureRandom
  const id = yield* secureRandom.uuidV7()

  return { id, number: Number.parseInt(id.slice(-6), 16) + 1 }
})

const storedPdf = Effect.gen(function* () {
  const { id } = yield* freshNumber
  const storedFiles = yield* StoredFiles

  const pdf = yield* Schema.decodeEffect(PdfAsset)({
    id,
    storageKey: `probe/locks/${id}`,
    mediaType: 'application/pdf',
    size: 10,
    pageCount: 1,
  })

  yield* storedFiles.add(pdf)

  return pdf.id
})

integration('the locks on an edition', shared => {
  shared.layer(onTestDatabase(sourceModule))(it => {
    it.effect('refuses a text an edition lacks when it is published while being shared', () =>
      Effect.gen(function* () {
        const editionRepository = yield* EditionRepository
        const manager = yield* staffVisitor(managing)
        const { number } = yield* freshNumber
        const documentId = yield* SourceWorld.storedDocument(`probe-lock-sharing-${number}`)
        const editionId = yield* SourceWorld.storedEdition(documentId)

        const [, refusal] = yield* overlap(
          editionRepository.publish(editionId),
          Effect.flip(
            ChangeEditionSharingCommand.execute({
              actorId: manager.userId,
              editionId,
              sharing: { availability: 'full_content', downloadable: false },
            }),
          ),
        )

        expect(refusal).toEqual(new SourceConflict())
      }),
    )

    it.effect('reuses an edition published meanwhile as a published one', () =>
      Effect.gen(function* () {
        const editionRepository = yield* EditionRepository
        const eliBuildRepository = yield* EliBuildRepository
        const eliImportStoring = yield* EliImportStoring
        const { userId } = yield* staffVisitor(managing)
        const { number } = yield* freshNumber
        const identifier = EliIdentifier.make(`DU/1906/${number}`)
        const act = baseText({ identifier, documentIdentifier: identifier })

        const documentId = yield* SourceWorld.storedDocument(`probe-lock-reuse-${number}`, {
          eliIdentifier: Option.some(identifier),
        })

        const editionId = yield* SourceWorld.storedEdition(documentId, {
          baseText: Option.some(identifier),
          stateDate: Option.some(act.stateDate),
          pdfAssetId: Option.some(yield* storedPdf),
        })

        yield* SourceWorld.storedSections(editionId, act.sections)

        const { id } = yield* eliBuildRepository.create({
          actorId: userId,
          identifier,
          amendments: Option.none(),
        })

        const [, imported] = yield* overlap(
          editionRepository.publish(editionId),
          eliImportStoring.store(loadedBuild({ id, act })),
        )

        expect(imported).toEqual(Option.some({ editionId, published: true }))
      }),
    )
  })
})
