import { expect } from '@effect/vitest'
import { sourcesManagePermission, type UserAccess } from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { Effect, Layer, Option, Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import * as Qualifications from '~backend/modules/qualifications/layers.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { FileUploads } from '~backend/runtime/storage/FileUploads.js'
import * as SqlStoredFiles from '~backend/runtime/storage/SqlStoredFiles.js'
import { PdfAsset } from '~backend/runtime/storage/StoredFileModel.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { overlap } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'
import { staffModule, staffVisitor } from '~backend/testing/StaffVisitors.js'

import * as ChangeEditionSharingCommand from '../application/editions/ChangeEditionSharingCommand.js'
import { EditionDiscarding } from '../application/editions/EditionDiscarding.js'
import { EliImportStoring } from '../application/eli-import/EliImportStoring.js'
import { EditionRepository } from '../application/ports/EditionRepository.js'
import { EliBuildReader } from '../application/ports/EliBuildReader.js'
import { EliBuildRepository } from '../application/ports/EliBuildRepository.js'
import { SourceReader } from '../application/ports/SourceReader.js'
import { SourceConflict } from '../domain/SourceErrors.js'
import * as Sources from '../layers.js'
import { baseText, loadedBuild } from './EliSamples.js'
import * as SourceWorld from './SourceWorld.js'

const sourceModule = Layer.mergeAll(Sources.services, EliImportStoring.layer).pipe(
  Layer.provideMerge(Qualifications.services),
  Layer.provideMerge(Qualifications.adapters),
  Layer.provideMerge(staffModule),
  Layer.provideMerge(Sources.adapters),
  Layer.provideMerge(SqlStoredFiles.layer),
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

const reusableDraft = Effect.gen(function* () {
  const eliBuildRepository = yield* EliBuildRepository
  const { userId } = yield* staffVisitor(managing)
  const { number } = yield* freshNumber
  const identifier = EliIdentifier.make(`DU/1907/${number}`)
  const act = baseText({ identifier, documentIdentifier: identifier })

  const documentId = yield* SourceWorld.storedDocument(`probe-lock-discard-${number}`, {
    eliIdentifier: Option.some(identifier),
  })

  const pdfAssetId = yield* storedPdf

  const editionId = yield* SourceWorld.storedEdition(documentId, {
    baseText: Option.some(identifier),
    stateDate: Option.some(act.stateDate),
    pdfAssetId: Option.some(pdfAssetId),
  })

  yield* SourceWorld.storedSections(editionId, act.sections)

  const { id } = yield* eliBuildRepository.create({
    actorId: userId,
    identifier,
    amendments: Option.none(),
  })

  const stored = loadedBuild({ id, act, files: [] })

  return { editionId, build: { ...stored, baseFile: { ...stored.baseFile, id: pdfAssetId } } }
})

const discard = (editionId: DocumentEditionId) =>
  EditionDiscarding.use(discarding =>
    discarding
      .lockDiscardable(editionId)
      .pipe(Effect.andThen(discarding.discard(editionId)), Effect.as('discarded')),
  )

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

    it.effect('builds anew when the draft it would reuse is discarded meanwhile', () =>
      Effect.gen(function* () {
        const eliImportStoring = yield* EliImportStoring
        const transaction = yield* Transaction
        const { editionId, build } = yield* reusableDraft

        const [, imported] = yield* overlap(
          discard(editionId),
          transaction.run(eliImportStoring.store(build)),
        )

        const stored = Option.getOrThrow(imported)

        expect(stored.published).toBe(false)
        expect(stored.editionId).not.toBe(editionId)
      }),
    )

    it.effect('discards a draft an import is reusing together with the build that took it', () =>
      Effect.gen(function* () {
        const eliImportStoring = yield* EliImportStoring
        const sourceReader = yield* SourceReader
        const eliBuildReader = yield* EliBuildReader
        const transaction = yield* Transaction
        const { editionId, build } = yield* reusableDraft

        const [imported, discarded] = yield* overlap(
          eliImportStoring.store(build),
          transaction.run(discard(editionId)),
        )

        expect(imported).toEqual(Option.some({ editionId, published: false }))
        expect(discarded).toBe('discarded')
        expect(yield* sourceReader.edition(editionId)).toEqual(Option.none())
        expect(yield* eliBuildReader.find(build.id)).toEqual(Option.none())
      }),
    )
  })
})
