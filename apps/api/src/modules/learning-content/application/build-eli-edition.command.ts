import {
  ByteSize,
  ContentAssetId,
  pdfMediaType,
} from '@inzpro/domain/modules/learning-content/content-asset'
import {
  fullContentAvailability,
  editorialConsolidationText,
  pdfOnlyAvailability,
} from '@inzpro/domain/modules/learning-content/document-edition'
import { SectionPosition } from '@inzpro/domain/modules/learning-content/document-section-address'
import {
  type EliBuildId,
  EliUnitCount,
  articleCountMismatch,
  amendmentUnresolved,
} from '@inzpro/domain/modules/learning-content/eli-build'
import { ReferenceDocumentCode } from '@inzpro/domain/modules/learning-content/reference-document'
import { joinWithDivider } from '@inzpro/utils/string'
import { DateTime, Effect, Option } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { Transaction } from '~api/lib/transaction.js'

import { contentAssetKey } from '../domain/content-upload.rules.js'
import { withSiblingPositions } from '../domain/document-section.rules.js'
import { compareEliSections, validateEliSections } from '../domain/eli-build.rules.js'
import { DuplicateEliSection, SourceConflict } from '../domain/errors.js'
import { ContentUploadRepository } from './content-upload.repository.js'
import { EliAmendmentsService } from './eli-amendments.service.js'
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
  const sourceReader = yield* SourceReader
  const knownDocument = yield* sourceReader.byEliIdentifier(act.documentIdentifier)

  const source = yield* Effect.gen(function* () {
    if (act.identifier === act.documentIdentifier) {
      return Option.some(act)
    }

    if (Option.isSome(knownDocument) && Option.isNone(run.value.amendments)) {
      return Option.none()
    }

    return Option.some((yield* eli.publication(act.documentIdentifier)).metadata)
  })

  const amendments = Option.isSome(run.value.amendments)
    ? yield* (yield* EliAmendmentsService).build(
        act,
        Option.getOrThrow(source),
        run.value.amendments.value,
      )
    : undefined

  const sections = amendments?.sections ?? act.sections
  const stateDate = amendments?.stateDate ?? act.stateDate
  const effectiveFrom = amendments?.stateDate ?? act.effectiveFrom
  const provisions = [...(amendments?.provisions ?? [])].sort()

  const editorial =
    amendments !== undefined && (provisions.length > 0 || amendments.warnings.length > 0)

  const { duplicate, warnings } = validateEliSections(
    sections,
    editorial ? Option.none() : act.pdf.articleCount,
  )

  const baseCountWarnings = editorial
    ? validateEliSections(act.sections, act.pdf.articleCount).warnings.filter(
        warning => warning.kind === articleCountMismatch,
      )
    : []

  if (Option.isSome(duplicate)) {
    return yield* new DuplicateEliSection({ address: duplicate.value })
  }

  const transaction = yield* Transaction
  const eliBuildRepository = yield* EliBuildRepository
  const sourceRepository = yield* SourceRepository
  const learningContentRepository = yield* LearningContentRepository
  const referenceDocumentReader = yield* ReferenceDocumentReader
  const fileStorage = yield* FileStorage
  const contentUploadRepository = yield* ContentUploadRepository
  const assetId = ContentAssetId.make(id)
  const createdAt = yield* DateTime.now

  const baseTitle = joinWithDivider(
    [
      Option.map(source, metadata => metadata.title.replace(/\.$/u, '')).pipe(
        Option.getOrElse(() => act.title),
      ),
      `${act.identifier === act.documentIdentifier ? '' : 't.j. '}${act.label}`,
    ],
    ' – ',
  )

  const baseUrl = `https://eli.gov.pl/eli/${act.identifier}/${act.identifier === act.documentIdentifier ? 'ogl' : 'tj'}`

  const files = [
    { ...act.pdf, id: assetId, title: baseTitle, sourceUrl: baseUrl },
    ...(yield* Effect.forEach(amendments?.files ?? [], file =>
      Effect.sync(() => ({ ...file, id: ContentAssetId.make(SecureRandom.uuidV7Unsafe()) })),
    )),
  ]

  for (const { id } of files) {
    yield* contentUploadRepository.trackStorageWrite({ id, mediaType: pdfMediaType, createdAt })
  }

  yield* transaction.run(
    Effect.gen(function* () {
      for (const identifier of [...new Set([act.identifier, act.documentIdentifier])].sort()) {
        yield* sourceRepository.lockEliIdentifier(identifier)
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
        stateDate,
        provisions,
      )

      const buildWarnings = [...warnings, ...baseCountWarnings, ...(amendments?.warnings ?? [])]

      const reusableEdition = yield* Effect.gen(function* () {
        if (Option.isNone(match)) {
          return Option.none()
        }

        const editionId = match.value.id

        if (amendments === undefined) {
          return sections.length === 0 || (yield* sourceReader.hasSections(editionId))
            ? match
            : Option.none()
        }

        const officialFiles = yield* sourceReader.officialFiles(editionId)
        const expectedFiles = editorial ? files : []

        const sameFiles =
          officialFiles.length === expectedFiles.length &&
          officialFiles.every((file, index) => file.sourceUrl === expectedFiles[index]?.sourceUrl)

        const blocked = yield* sourceReader.hasBuildWarning(editionId, amendmentUnresolved)

        if (
          !sameFiles ||
          blocked !== buildWarnings.some(warning => warning.kind === amendmentUnresolved)
        ) {
          return Option.none()
        }

        const stored = yield* referenceDocumentReader.siblingOrderedEditionSections(editionId)
        const diff = compareEliSections(editionId, stored, sections)

        return diff.added.length + diff.changed.length + diff.removed.length === 0
          ? match
          : Option.none()
      })

      const previous = act.hasHtml
        ? yield* sourceReader.previousStructuredEdition(
            document.id,
            effectiveFrom,
            Option.map(reusableEdition, edition => edition.id),
          )
        : Option.none()

      const comparison = Option.isSome(previous)
        ? Option.some(
            compareEliSections(
              previous.value.id,
              yield* referenceDocumentReader.siblingOrderedEditionSections(previous.value.id),
              sections,
            ),
          )
        : Option.none()

      const report = {
        stateDate,
        unitCount: EliUnitCount.make(sections.length),
        warnings: buildWarnings,
        changes: amendments?.changes ?? [],
        pdfArticleCount: act.pdf.articleCount,
        comparison,
      }

      if (Option.isSome(reusableEdition)) {
        yield* eliBuildRepository.complete(id, reusableEdition.value.id, report)

        for (const file of files) {
          yield* contentUploadRepository.remove(file.id)
        }

        return
      }

      for (const { id, pageCount, body } of files) {
        yield* contentUploadRepository.lock(id)
        yield* learningContentRepository.createAsset({
          id,
          storageKey: contentAssetKey(id),
          mediaType: pdfMediaType,
          pageCount,
          size: ByteSize.make(body.byteLength),
        })
      }

      const edition = yield* sourceRepository.createEdition({
        documentId: document.id,
        label: editorial
          ? `tekst ujednolicony wg wykazu, stan na ${DateTime.formatIsoDateUtc(stateDate)}`
          : act.label,
        textKind: editorial ? editorialConsolidationText : act.textKind,
        effectiveFrom,
        externalUrl: baseUrl,
        pdfAssetId: Option.some(assetId),
        availability: sections.length > 0 ? fullContentAvailability : pdfOnlyAvailability,
        downloadable: true,
        baseText: Option.some(act.identifier),
        amendingProvisions: provisions,
        stateDate: Option.some(stateDate),
      })

      yield* learningContentRepository.addEditionSections(
        withSiblingPositions(sections, section => Option.getOrNull(section.parentAddress)).map(
          section => ({
            ...section,
            editionId: edition.id,
            position: SectionPosition.make(section.position),
          }),
        ),
      )

      if (editorial) {
        yield* sourceRepository.recordOfficialFiles(
          edition.id,
          files.map(({ id, title, sourceUrl }, position) => ({
            assetId: id,
            title,
            sourceUrl,
            position,
          })),
        )
      }

      yield* eliBuildRepository.complete(id, edition.id, report)

      for (const { id, body } of files) {
        yield* fileStorage.put({ key: contentAssetKey(id), mediaType: pdfMediaType, body })
        yield* contentUploadRepository.remove(id)
      }
    }),
  )
})
