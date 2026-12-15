import {
  ByteSize,
  ContentAssetId,
  pdfMediaType,
} from '@inzpro/domain/modules/learning-content/content-asset'
import {
  fullContentAvailability,
  pdfOnlyAvailability,
} from '@inzpro/domain/modules/learning-content/document-edition'
import { type EliBuildId, EliUnitCount } from '@inzpro/domain/modules/learning-content/eli-build'
import { ReferenceDocumentCode } from '@inzpro/domain/modules/learning-content/reference-document'
import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~api/lib/transaction.js'

import { contentAssetKey } from '../domain/content-upload.rules.js'
import { withSiblingPositions } from '../domain/document-section.rules.js'
import { compareEliSections, validateEliSections } from '../domain/eli-build.rules.js'
import { DuplicateEliSection, SourceConflict } from '../domain/errors.js'
import { SectionPosition } from '../domain/learning-content.model.js'
import { ContentUploadRepository } from './content-upload.repository.js'
import { EliBaseTextService } from './eli-base-text.service.js'
import { EliBuildReader } from './eli-build.reader.js'
import { EliBuildRepository } from './eli-build.repository.js'
import { Eli } from './eli.service.js'
import { FileStorage } from './file-storage.service.js'
import { LearningContentRepository } from './learning-content.repository.js'
import { ReferenceDocumentReader } from './reference-document.reader.js'
import { SourceReader } from './source.reader.js'
import { SourceRepository } from './source.repository.js'

export const buildEliEdition = Effect.fn('LearningContent.buildEliEdition')(function* (
  id: EliBuildId,
) {
  const eliBuildReader = yield* EliBuildReader
  const run = yield* eliBuildReader.find(id)

  if (Option.isNone(run) || Option.isSome(run.value.editionId)) {
    return
  }

  const eli = yield* Eli
  const eliBaseTextService = yield* EliBaseTextService
  const act = yield* eliBaseTextService.load(run.value.identifier)
  const { duplicate, warnings } = validateEliSections(act.sections, act.pdf.articleCount)

  if (Option.isSome(duplicate)) {
    return yield* new DuplicateEliSection({ address: duplicate.value })
  }

  const sourceReader = yield* SourceReader
  const knownDocument = yield* sourceReader.byEliIdentifier(act.documentIdentifier)

  const source = yield* Effect.gen(function* () {
    if (act.identifier === act.documentIdentifier) {
      return Option.some(act)
    }

    if (Option.isSome(knownDocument)) {
      return Option.none()
    }

    return Option.some((yield* eli.publication(act.documentIdentifier)).metadata)
  })

  const transaction = yield* Transaction
  const eliBuildRepository = yield* EliBuildRepository
  const sourceRepository = yield* SourceRepository
  const learningContentRepository = yield* LearningContentRepository
  const referenceDocumentReader = yield* ReferenceDocumentReader
  const fileStorage = yield* FileStorage
  const contentUploadRepository = yield* ContentUploadRepository
  const assetId = ContentAssetId.make(id)
  const storageKey = contentAssetKey(assetId)
  const createdAt = yield* DateTime.now

  yield* contentUploadRepository.trackStorageWrite({
    id: assetId,
    mediaType: pdfMediaType,
    createdAt,
  })

  yield* transaction.run(
    Effect.gen(function* () {
      yield* sourceRepository.lockEliIdentifier(act.identifier)

      if (act.identifier !== act.documentIdentifier) {
        yield* sourceRepository.lockEliIdentifier(act.documentIdentifier)
      }

      const current = yield* eliBuildReader.find(id)

      if (Option.isNone(current) || Option.isSome(current.value.editionId)) {
        return
      }

      const existing = yield* sourceReader.byEliIdentifier(act.documentIdentifier)

      const document = yield* Option.match(existing, {
        onSome: Effect.succeed,
        onNone: () =>
          Option.match(source, {
            onSome: metadata =>
              sourceRepository.create({
                kind: metadata.documentKind,
                code: ReferenceDocumentCode.make(
                  `eli-${act.documentIdentifier.toLowerCase().replaceAll('/', '-')}`,
                ),
                abbreviation: metadata.label,
                title: metadata.title,
                description: Option.none(),
                eliIdentifier: Option.some(act.documentIdentifier),
              }),
            onNone: () => Effect.fail(new SourceConflict()),
          }),
      })

      const match = yield* sourceReader.matchingBaseEdition(
        document.id,
        act.identifier,
        act.stateDate,
      )

      const identical =
        Option.isSome(match) && (!act.hasHtml || (yield* sourceReader.hasSections(match.value.id)))
          ? match
          : Option.none()

      const previous = act.hasHtml
        ? yield* sourceReader.previousStructuredEdition(
            document.id,
            act.effectiveFrom,
            Option.map(identical, edition => edition.id),
          )
        : Option.none()

      const comparison = Option.isSome(previous)
        ? Option.some(
            compareEliSections(
              previous.value.id,
              yield* referenceDocumentReader.siblingOrderedEditionSections(previous.value.id),
              act.sections,
            ),
          )
        : Option.none()

      const report = {
        stateDate: act.stateDate,
        unitCount: EliUnitCount.make(act.sections.length),
        warnings,
        pdfArticleCount: act.pdf.articleCount,
        comparison,
      }

      if (Option.isSome(identical)) {
        yield* eliBuildRepository.complete(id, identical.value.id, report)
        yield* contentUploadRepository.remove(assetId)

        return
      }

      yield* contentUploadRepository.lock(assetId)
      yield* learningContentRepository.createAsset({
        id: assetId,
        storageKey,
        mediaType: pdfMediaType,
        pageCount: act.pdf.pageCount,
        size: ByteSize.make(act.pdf.body.byteLength),
      })

      const edition = yield* sourceRepository.createEdition({
        documentId: document.id,
        label: act.label,
        textKind: act.textKind,
        effectiveFrom: act.effectiveFrom,
        externalUrl: `https://eli.gov.pl/eli/${act.identifier}/${act.identifier === act.documentIdentifier ? 'ogl' : 'tj'}`,
        pdfAssetId: Option.some(assetId),
        availability: act.hasHtml ? fullContentAvailability : pdfOnlyAvailability,
        downloadable: true,
        baseText: Option.some(act.identifier),
        amendingProvisions: [],
        stateDate: Option.some(act.stateDate),
      })

      yield* learningContentRepository.addEditionSections(
        withSiblingPositions(act.sections, section => Option.getOrNull(section.parentAddress)).map(
          section => ({
            ...section,
            editionId: edition.id,
            position: SectionPosition.make(section.position),
          }),
        ),
      )
      yield* eliBuildRepository.complete(id, edition.id, report)
      yield* fileStorage.put({ key: storageKey, mediaType: pdfMediaType, body: act.pdf.body })
      yield* contentUploadRepository.remove(assetId)
    }),
  )
})
