import { ByteSize, pdfMediaType } from '@inzpro/domain/modules/learning-content/content-asset'
import {
  type DocumentEditionId,
  editorialConsolidationText,
  fullContentAvailability,
  pdfOnlyAvailability,
} from '@inzpro/domain/modules/learning-content/document-edition'
import type { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import {
  amendmentUnresolved,
  EliUnitCount,
} from '@inzpro/domain/modules/learning-content/eli-build'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Context, Effect, Layer, Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'
import { FileUploads } from '~backend/runtime/storage/FileUploads.js'

import { positionSections } from '../../domain/DocumentSectionRules.js'
import {
  baseFileUrl,
  consolidationLabel,
  failureReason,
  importedDocumentCode,
  mergeReusedReport,
} from '../../domain/eli-import/EliImportRules.js'
import type { EliBuildFailure } from '../../domain/EliBuildModel.js'
import type { EliBuildReport } from '../../domain/EliBuildModel.js'
import { compareEliSections } from '../../domain/EliBuildRules.js'
import type { DocumentSection } from '../../domain/ReferenceDocumentModel.js'
import { SourceConflict } from '../../domain/SourceErrors.js'
import { EditionRepository } from '../ports/EditionRepository.js'
import { EliBuildReader } from '../ports/EliBuildReader.js'
import { EliBuildRepository } from '../ports/EliBuildRepository.js'
import { ReferenceDocumentReader } from '../ports/ReferenceDocumentReader.js'
import { ReferenceDocumentRepository } from '../ports/ReferenceDocumentRepository.js'
import { SourceReader } from '../ports/SourceReader.js'
import type { LoadedBuild } from './EliImportLoading.js'

export type ImportedEdition = {
  readonly editionId: DocumentEditionId
  readonly published: boolean
}

export class EliImportStoring extends Context.Service<
  EliImportStoring,
  {
    readonly store: (
      loaded: LoadedBuild,
    ) => Effect.Effect<Option.Option<ImportedEdition>, InfrastructureError | SourceConflict>
    readonly recordFailure: (
      buildId: EliBuildId,
      error: EliBuildFailure,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/sources/EliImportStoring') {
  static readonly layer = Layer.effect(
    EliImportStoring,
    Effect.gen(function* () {
      const sourceReader = yield* SourceReader
      const referenceDocumentRepository = yield* ReferenceDocumentRepository
      const referenceDocumentReader = yield* ReferenceDocumentReader
      const editionRepository = yield* EditionRepository
      const eliBuildReader = yield* EliBuildReader
      const eliBuildRepository = yield* EliBuildRepository
      const fileUploads = yield* FileUploads

      const findOrCreateDocument = Effect.fnUntraced(function* (loaded: LoadedBuild) {
        const { documentIdentifier } = loaded.act
        const existing = yield* sourceReader.byEliIdentifier(documentIdentifier)

        if (Option.isSome(existing)) {
          return existing.value
        }

        if (Option.isNone(loaded.original)) {
          return yield* new SourceConflict()
        }

        let attempt = 1
        let code = importedDocumentCode(documentIdentifier, attempt)

        while (Option.isSome(yield* sourceReader.byCode(code))) {
          attempt += 1
          code = importedDocumentCode(documentIdentifier, attempt)
        }

        const metadata = loaded.original.value

        return yield* referenceDocumentRepository.create({
          kind: metadata.documentKind,
          code,
          abbreviation: metadata.label,
          title: metadata.title,
          description: Option.none(),
          eliIdentifier: Option.some(documentIdentifier),
        })
      })

      const reusableEdition = Effect.fnUntraced(function* (
        loaded: LoadedBuild,
        editionId: DocumentEditionId,
      ) {
        yield* editionRepository.lockEdition(editionId)

        const candidate = yield* sourceReader.edition(editionId)

        if (Option.isNone(candidate) || Option.isSome(candidate.value.publishedAt)) {
          return candidate
        }

        if (!loaded.amended) {
          return loaded.sections.length === 0 || (yield* sourceReader.hasSections(editionId))
            ? candidate
            : Option.none()
        }

        const officialFiles = yield* sourceReader.officialFiles(editionId)
        const expectedFiles = loaded.editorial ? loaded.files : []

        const sameFiles =
          officialFiles.length === expectedFiles.length &&
          officialFiles.every((file, index) => file.sourceUrl === expectedFiles[index]?.sourceUrl)

        const blocked = yield* eliBuildReader.hasOpenWarning(
          editionId,
          Option.some(amendmentUnresolved),
        )

        if (
          !sameFiles ||
          blocked !== loaded.warnings.some(warning => warning.kind === amendmentUnresolved)
        ) {
          return Option.none()
        }

        const stored = yield* referenceDocumentReader.siblingOrderedEditionSections(editionId)
        const difference = compareEliSections(editionId, stored, loaded.sections)

        return difference.added.length + difference.changed.length + difference.removed.length === 0
          ? candidate
          : Option.none()
      })

      const createEdition = Effect.fnUntraced(function* (
        loaded: LoadedBuild,
        documentId: ReferenceDocumentId,
      ) {
        const { act, editorial, sections } = loaded

        yield* Effect.forEach(loaded.files, ({ id, storageKey, pageCount, body }) =>
          fileUploads.record({
            id,
            storageKey,
            mediaType: pdfMediaType,
            pageCount,
            size: ByteSize.make(body.byteLength),
          }),
        )

        const edition = yield* editionRepository.create({
          documentId,
          label: editorial ? consolidationLabel(loaded.stateDate) : act.label,
          textKind: editorial ? editorialConsolidationText : act.textKind,
          effectiveFrom: loaded.effectiveFrom,
          externalUrl: baseFileUrl(act),
          pdfAssetId: Option.some(loaded.baseFile.id),
          availability: sections.length > 0 ? fullContentAvailability : pdfOnlyAvailability,
          downloadable: true,
          baseText: Option.some(act.identifier),
          amendingProvisions: loaded.provisions,
          stateDate: Option.some(loaded.stateDate),
        })

        yield* editionRepository.replaceSections(edition.id, positionSections(sections))

        if (editorial) {
          yield* editionRepository.recordOfficialFiles(
            edition.id,
            loaded.files.map(({ id, title, sourceUrl }, position) => ({
              assetId: id,
              title,
              sourceUrl,
              position,
            })),
          )
        }

        return edition.id
      })

      return EliImportStoring.of({
        store: Effect.fn('Sources.EliImportStoring.store')(function* (loaded) {
          const { id, act, sections } = loaded

          for (const identifier of [...new Set([act.identifier, act.documentIdentifier])].sort()) {
            yield* referenceDocumentRepository.lockEliIdentifier(identifier)
          }

          const current = yield* eliBuildReader.find(id)

          if (Option.isNone(current) || Option.isSome(current.value.editionId)) {
            return Option.none()
          }

          const document = yield* findOrCreateDocument(loaded)

          const match = yield* sourceReader.matchingBaseEdition(
            document.id,
            act.identifier,
            loaded.stateDate,
            loaded.provisions,
          )

          const reused = Option.isSome(match)
            ? yield* reusableEdition(loaded, match.value.id)
            : Option.none()

          const previous = act.hasHtml
            ? yield* sourceReader.previousStructuredEdition(
                document.id,
                loaded.effectiveFrom,
                Option.map(reused, edition => edition.id),
              )
            : Option.none()

          const baseline: ReadonlyArray<DocumentSection> = Option.isSome(previous)
            ? yield* referenceDocumentReader.siblingOrderedEditionSections(previous.value.id)
            : act.sections

          const report: EliBuildReport = {
            stateDate: loaded.stateDate,
            unitCount: EliUnitCount.make(sections.length),
            warnings: loaded.warnings,
            changes: loaded.changes,
            pdfArticleCount: act.pdf.articleCount,
            comparison: Option.map(previous, edition =>
              compareEliSections(edition.id, baseline, sections),
            ),
            amendmentBase: act.hasHtml ? Option.some(baseline) : Option.none(),
          }

          if (Option.isNone(reused)) {
            const editionId = yield* createEdition(loaded, document.id)

            yield* eliBuildRepository.complete(id, editionId, report)

            return Option.some({ editionId, published: false })
          }

          const editionId = reused.value.id
          const published = Option.isSome(reused.value.publishedAt)
          const linkedBuild = yield* eliBuildReader.firstEditionBuild(editionId)

          const linked = Option.isSome(linkedBuild)
            ? yield* eliBuildReader.find(linkedBuild.value)
            : Option.none()

          const kept = Option.getOrElse(
            Option.flatMap(linked, build => build.report),
            () => report,
          )

          yield* eliBuildRepository.complete(
            id,
            editionId,
            mergeReusedReport(kept, report, published),
          )

          return Option.some({ editionId, published })
        }),
        recordFailure: Effect.fn('Sources.EliImportStoring.recordFailure')(
          function* (buildId, error) {
            const reason = failureReason(error)

            if (Option.isSome(reason)) {
              yield* eliBuildRepository.recordFailure(buildId, reason.value)
            }
          },
        ),
      })
    }),
  )
}
