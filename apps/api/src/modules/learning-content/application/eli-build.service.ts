import {
  ByteSize,
  ContentAssetId,
  pdfMediaType,
} from '@inzpro/domain/modules/learning-content/content-asset'
import {
  type DocumentEditionId,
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
import { Context, DateTime, Effect, Layer, Option } from 'effect'
import { SecureRandom } from 'effect/crypto'

import { contentAssetKey } from '../domain/content-upload.rules.js'
import { withSiblingPositions } from '../domain/document-section.rules.js'
import type { EliAmendmentChange, EliBuildReport } from '../domain/eli-build.model.js'
import {
  compareEliSections,
  validateEliSections,
  warningIdentity,
} from '../domain/eli-build.rules.js'
import {
  DuplicateEliSection,
  SourceConflict,
  type OfficialEliPdfUnavailable,
} from '../domain/errors.js'
import { ContentUploadRepository } from './content-upload.repository.js'
import { EliAmendmentsService } from './eli-amendments.service.js'
import { EliBaseTextService } from './eli-base-text.service.js'
import { EliBuildReader } from './eli-build.reader.js'
import { EliBuildRepository } from './eli-build.repository.js'
import { Eli } from './eli.service.js'
import type {
  EliReadError,
  EliDocumentParseError,
  FileStorageError,
  LearningContentReadError,
  LearningContentWriteError,
} from './errors.js'
import { FileStorage } from './file-storage.service.js'
import { LearningContentRepository } from './learning-content.repository.js'
import { ReferenceDocumentReader } from './reference-document.reader.js'
import { SourceReader } from './source.reader.js'
import { SourceRepository } from './source.repository.js'

type CommittedBuild = { readonly editionId: DocumentEditionId; readonly published: boolean }

type FinalizeError =
  | LearningContentReadError
  | LearningContentWriteError
  | FileStorageError
  | SourceConflict

type PreparedBuild = {
  readonly finalize: Effect.Effect<Option.Option<CommittedBuild>, FinalizeError>
}

type PreparationError =
  | EliReadError
  | EliDocumentParseError
  | OfficialEliPdfUnavailable
  | LearningContentReadError
  | LearningContentWriteError
  | DuplicateEliSection

export class EliBuildService extends Context.Service<
  EliBuildService,
  {
    readonly prepare: (
      id: EliBuildId,
    ) => Effect.Effect<Option.Option<PreparedBuild>, PreparationError>
  }
>()('api/modules/learning-content/EliBuildService') {
  static readonly layer = Layer.effect(
    EliBuildService,
    Effect.gen(function* () {
      const eliBuildReader = yield* EliBuildReader
      const eli = yield* Eli
      const eliBaseTextService = yield* EliBaseTextService
      const eliAmendmentsService = yield* EliAmendmentsService
      const sourceReader = yield* SourceReader
      const eliBuildRepository = yield* EliBuildRepository
      const sourceRepository = yield* SourceRepository
      const learningContentRepository = yield* LearningContentRepository
      const referenceDocumentReader = yield* ReferenceDocumentReader
      const fileStorage = yield* FileStorage
      const contentUploadRepository = yield* ContentUploadRepository

      return EliBuildService.of({
        prepare: Effect.fn('EliBuildService.prepare')(function* (id) {
          const run = yield* eliBuildReader.find(id)

          if (Option.isNone(run) || Option.isSome(run.value.editionId)) {
            return Option.none()
          }

          const act = yield* eliBaseTextService.load(run.value.identifier)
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
            ? Option.some(
                yield* eliAmendmentsService.build(
                  act,
                  Option.getOrThrow(source),
                  run.value.amendments.value,
                ),
              )
            : Option.none()

          const {
            sections,
            stateDate,
            effectiveFrom,
            changes,
            warnings: amendmentWarnings,
            files: amendmentFiles,
            provisions: requestedProvisions,
          } = Option.match(amendments, {
            onSome: result => ({ ...result, effectiveFrom: result.stateDate }),
            onNone: () => ({
              sections: act.sections,
              stateDate: act.stateDate,
              effectiveFrom: act.effectiveFrom,
              changes: [],
              warnings: [],
              files: [],
              provisions: [],
            }),
          })

          const provisions = [...requestedProvisions].sort()
          const editorial = provisions.length > 0 || amendmentWarnings.length > 0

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
            ...(yield* Effect.forEach(amendmentFiles, file =>
              Effect.sync(() => ({
                ...file,
                id: ContentAssetId.make(SecureRandom.uuidV7Unsafe()),
              })),
            )),
          ]

          for (const { id } of files) {
            yield* contentUploadRepository.trackStorageWrite({
              id,
              mediaType: pdfMediaType,
              createdAt,
            })
          }

          const finalize = Effect.fn('EliBuildService.finalize')(function* () {
            for (const identifier of [
              ...new Set([act.identifier, act.documentIdentifier]),
            ].sort()) {
              yield* sourceRepository.lockEliIdentifier(identifier)
            }

            const current = yield* eliBuildReader.find(id)

            if (Option.isNone(current) || Option.isSome(current.value.editionId)) {
              return Option.none()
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

            const buildWarnings = [...warnings, ...baseCountWarnings, ...amendmentWarnings]

            const reusableEdition = yield* Effect.gen(function* () {
              if (Option.isNone(match)) {
                return Option.none()
              }

              const editionId = match.value.id
              yield* sourceRepository.lockEdition(editionId)
              const candidate = yield* sourceReader.edition(editionId)

              if (Option.isNone(candidate)) {
                return Option.none()
              }

              if (Option.isSome(candidate.value.publishedAt)) {
                return candidate
              }

              if (Option.isNone(amendments)) {
                return sections.length === 0 || (yield* sourceReader.hasSections(editionId))
                  ? candidate
                  : Option.none()
              }

              const officialFiles = yield* sourceReader.officialFiles(editionId)
              const expectedFiles = editorial ? files : []

              const sameFiles =
                officialFiles.length === expectedFiles.length &&
                officialFiles.every(
                  (file, index) => file.sourceUrl === expectedFiles[index]?.sourceUrl,
                )

              const blocked = yield* sourceReader.hasBuildWarning(
                editionId,
                Option.some(amendmentUnresolved),
              )

              if (
                !sameFiles ||
                blocked !== buildWarnings.some(warning => warning.kind === amendmentUnresolved)
              ) {
                return Option.none()
              }

              const stored = yield* referenceDocumentReader.siblingOrderedEditionSections(editionId)
              const diff = compareEliSections(editionId, stored, sections)

              return diff.added.length + diff.changed.length + diff.removed.length === 0
                ? candidate
                : Option.none()
            })

            const previous = act.hasHtml
              ? yield* sourceReader.previousStructuredEdition(
                  document.id,
                  effectiveFrom,
                  Option.map(reusableEdition, edition => edition.id),
                )
              : Option.none()

            const baseline = Option.isSome(previous)
              ? yield* referenceDocumentReader.siblingOrderedEditionSections(previous.value.id)
              : act.sections

            const comparison = Option.map(previous, edition =>
              compareEliSections(edition.id, baseline, sections),
            )

            const report: EliBuildReport = {
              stateDate,
              unitCount: EliUnitCount.make(sections.length),
              warnings: buildWarnings,
              changes: changes,
              pdfArticleCount: act.pdf.articleCount,
              comparison,
              amendmentBase: act.hasHtml ? Option.some(baseline) : Option.none(),
            }

            if (Option.isSome(reusableEdition)) {
              const editionId = reusableEdition.value.id
              const published = Option.isSome(reusableEdition.value.publishedAt)
              const linkedBuild = yield* sourceReader.firstEditionBuild(editionId)

              const linkedReport = Option.isSome(linkedBuild)
                ? yield* sourceReader.warningReport(editionId, linkedBuild.value)
                : Option.none()

              const canonicalReport = Option.getOrElse(linkedReport, () => report)
              const knownWarnings = new Set(canonicalReport.warnings.map(warningIdentity))

              const warnings = published
                ? canonicalReport.warnings.map(warning => ({ ...warning, handled: true }))
                : [
                    ...canonicalReport.warnings,
                    ...buildWarnings.filter(
                      warning => !knownWarnings.has(warningIdentity(warning)),
                    ),
                  ]

              const canonicalBase = Option.map(
                canonicalReport.comparison,
                value => value.previousEditionId,
              )

              const currentBase = Option.map(report.comparison, value => value.previousEditionId)
              const sameBase = Option.getOrNull(canonicalBase) === Option.getOrNull(currentBase)

              const instructionKey = ({
                identifier,
                article,
                point,
                address,
              }: EliAmendmentChange) => JSON.stringify([identifier, article, point, address])

              const rebuiltInstructions = new Map(
                changes.map(change => [instructionKey(change), change.instruction]),
              )

              const reusedReport = {
                ...canonicalReport,
                amendmentBase: sameBase
                  ? Option.orElse(canonicalReport.amendmentBase, () => report.amendmentBase)
                  : canonicalReport.amendmentBase,
                changes: (canonicalReport.changes ?? []).map(change => ({
                  ...change,
                  instruction: Option.orElse(
                    change.instruction,
                    () => rebuiltInstructions.get(instructionKey(change)) ?? Option.none(),
                  ),
                })),
                warnings,
              }

              yield* eliBuildRepository.complete(id, editionId, reusedReport)

              for (const file of files) {
                yield* contentUploadRepository.remove(file.id)
              }

              return Option.some({ editionId, published })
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
              withSiblingPositions(sections, section =>
                Option.getOrNull(section.parentAddress),
              ).map(section => ({
                ...section,
                editionId: edition.id,
                position: SectionPosition.make(section.position),
              })),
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

            return Option.some({ editionId: edition.id, published: false })
          })

          return Option.some({ finalize: finalize() })
        }),
      })
    }),
  )
}
