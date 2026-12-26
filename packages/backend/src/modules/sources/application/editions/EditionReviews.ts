import type { OffsetPage } from '@inzpro/domain/common/pagination'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import {
  type DocumentSectionAddress,
  SectionPosition,
} from '@inzpro/domain/modules/learning-content/document-section-address'
import { type EliBuildId, EliUnitCount } from '@inzpro/domain/modules/learning-content/eli-build'
import {
  readEliIdentifier,
  type EliIdentifier,
} from '@inzpro/domain/modules/learning-content/eli-identifier'
import { Context, Effect, Layer, Option } from 'effect'
import { offsetWindow, type OffsetPageRequest } from '~backend/runtime/database/OffsetPagination.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { openWarnings, type RecordedWarning } from '../../domain/editions/BuildWarningRules.js'
import type { EliAmendmentChange } from '../../domain/EliBuildModel.js'
import { commonSiblingPositions, compareEliSections } from '../../domain/EliBuildRules.js'
import { EliBuildNotFound } from '../../domain/EliErrors.js'
import type { DocumentSection } from '../../domain/ReferenceDocumentModel.js'
import { ReferenceDocumentNotFound } from '../../domain/SourceErrors.js'
import { EliBuildReader } from '../ports/EliBuildReader.js'
import { ReferenceDocumentReader } from '../ports/ReferenceDocumentReader.js'
import { SourceReader } from '../ports/SourceReader.js'
import { ReferenceDocuments } from '../ReferenceDocuments.js'

export type EditionReview = {
  readonly editionId: DocumentEditionId
  readonly buildId: EliBuildId
  readonly label: string
  readonly unitCount: EliUnitCount
  readonly amendingActs: ReadonlyArray<EliIdentifier>
  readonly addedCount: Option.Option<EliUnitCount>
  readonly changedCount: Option.Option<EliUnitCount>
  readonly removedCount: Option.Option<EliUnitCount>
  readonly warnings: ReadonlyArray<RecordedWarning>
}

export type EditionReviewChange = {
  readonly before: DocumentSection
  readonly after: DocumentSection
  readonly beforePosition: SectionPosition
  readonly afterPosition: SectionPosition
  readonly buildIdentifier: EliIdentifier
  readonly instructions: ReadonlyArray<EliAmendmentChange>
  readonly manualInstructions: ReadonlyArray<string>
}

type ReviewError = InfrastructureError | EliBuildNotFound

export class EditionReviews extends Context.Service<
  EditionReviews,
  {
    readonly read: (
      editionId: DocumentEditionId,
      buildId: EliBuildId,
    ) => Effect.Effect<EditionReview, ReviewError | ReferenceDocumentNotFound>
    readonly listChanges: (
      editionId: DocumentEditionId,
      buildId: EliBuildId,
      request: OffsetPageRequest<never>,
    ) => Effect.Effect<OffsetPage<EditionReviewChange>, ReviewError>
  }
>()('backend/sources/EditionReviews') {
  static readonly layer = Layer.effect(
    EditionReviews,
    Effect.gen(function* () {
      const eliBuildReader = yield* EliBuildReader
      const referenceDocumentReader = yield* ReferenceDocumentReader
      const referenceDocuments = yield* ReferenceDocuments
      const sourceReader = yield* SourceReader

      const publishedBaseline = Effect.fnUntraced(function* (editionId: DocumentEditionId) {
        const edition = yield* sourceReader.edition(editionId)

        if (Option.isNone(edition)) {
          return Option.none()
        }

        const published = yield* sourceReader.previousPublishedStructuredEdition(
          edition.value.documentId,
          edition.value.effectiveFrom,
          Option.some(editionId),
        )

        if (Option.isNone(published)) {
          return Option.none()
        }

        return Option.some(
          yield* referenceDocumentReader.siblingOrderedEditionSections(published.value.id),
        )
      })

      const compare = Effect.fnUntraced(function* (
        editionId: DocumentEditionId,
        buildId: EliBuildId,
      ) {
        const build = yield* eliBuildReader.find(buildId)
        const report = Option.flatMap(build, row => row.report)

        if (
          Option.isNone(build) ||
          !Option.contains(build.value.editionId, editionId) ||
          Option.isNone(report)
        ) {
          return yield* new EliBuildNotFound()
        }

        const previous = Option.map(
          report.value.comparison,
          comparison => comparison.previousEditionId,
        )

        const baseline = Effect.gen(function* () {
          if (Option.isNone(previous)) {
            return report.value.amendmentBase
          }

          const recorded = yield* sourceReader.edition(previous.value)

          if (Option.isNone(recorded)) {
            return yield* publishedBaseline(editionId)
          }

          if (Option.isSome(report.value.amendmentBase)) {
            return report.value.amendmentBase
          }

          if (Option.isSome(recorded.value.publishedAt)) {
            return Option.some(
              yield* referenceDocumentReader.siblingOrderedEditionSections(previous.value),
            )
          }

          return Option.none()
        })

        const [after, storedBaseline] = yield* Effect.all(
          [referenceDocumentReader.siblingOrderedEditionSections(editionId), baseline],
          { concurrency: 'unbounded' },
        )

        const before = Option.getOrElse(storedBaseline, () => [])

        return {
          after,
          before,
          comparison: compareEliSections(
            Option.getOrElse(previous, () => editionId),
            before,
            after,
          ),
          buildIdentifier: build.value.identifier,
          instructions: report.value.changes,
          manualInstructions: report.value.warnings.flatMap(warning =>
            Option.isSome(warning.resolutionAddress) && warning.instruction !== undefined
              ? [{ address: warning.resolutionAddress.value, instruction: warning.instruction }]
              : [],
          ),
          comparisonAvailable:
            Option.isSome(storedBaseline) || (report.value.unitCount === 0 && after.length === 0),
        }
      })

      return EditionReviews.of({
        read: Effect.fn('Sources.EditionReviews.read')(function* (editionId, buildId) {
          const [edition, { after, comparison, comparisonAvailable }] = yield* Effect.all(
            [referenceDocuments.requireEdition(editionId), compare(editionId, buildId)],
            { concurrency: 'unbounded' },
          )

          const warnings = Option.isSome(edition.publishedAt)
            ? []
            : openWarnings(yield* eliBuildReader.editionWarnings(editionId))

          const count = (addresses: ReadonlyArray<DocumentSectionAddress>) =>
            comparisonAvailable ? Option.some(EliUnitCount.make(addresses.length)) : Option.none()

          return {
            editionId,
            buildId,
            label: edition.label,
            unitCount: EliUnitCount.make(after.length),
            amendingActs: [
              ...new Set(
                edition.amendingProvisions.flatMap(provision =>
                  Option.toArray(readEliIdentifier(provision.split(/\s/u, 1)[0] ?? '')),
                ),
              ),
            ],
            addedCount: count(comparison.added),
            changedCount: count(comparison.changed),
            removedCount: count(comparison.removed),
            warnings,
          }
        }),
        listChanges: Effect.fn('Sources.EditionReviews.listChanges')(
          function* (editionId, buildId, request) {
            const { after, before, comparison, buildIdentifier, instructions, manualInstructions } =
              yield* compare(editionId, buildId)

            const changedAddresses = new Set(comparison.changed)
            const window = offsetWindow(request)
            const previousUnits = new Map(before.map(unit => [unit.address, unit]))

            const common = new Set(
              after.flatMap(unit => (previousUnits.has(unit.address) ? [unit.address] : [])),
            )

            const beforePositions = commonSiblingPositions(before, common)
            const afterPositions = commonSiblingPositions(after, common)
            const instructionsByAddress = Map.groupBy(instructions, change => change.address)
            const manualByAddress = Map.groupBy(manualInstructions, change => change.address)

            const changes = after.flatMap(unit => {
              const earlier = previousUnits.get(unit.address)
              const beforePosition = beforePositions.get(unit.address)
              const afterPosition = afterPositions.get(unit.address)

              if (
                !changedAddresses.has(unit.address) ||
                earlier === undefined ||
                beforePosition === undefined ||
                afterPosition === undefined
              ) {
                return []
              }

              return [
                {
                  before: earlier,
                  after: unit,
                  beforePosition: SectionPosition.make(beforePosition),
                  afterPosition: SectionPosition.make(afterPosition),
                  buildIdentifier,
                  instructions: instructionsByAddress.get(unit.address) ?? [],
                  manualInstructions: [
                    ...new Set(
                      (manualByAddress.get(unit.address) ?? []).map(change => change.instruction),
                    ),
                  ],
                },
              ]
            })

            return {
              data: changes.slice(window.offset, window.offset + window.limit),
              meta: { total: changes.length, ...window },
            }
          },
        ),
      })
    }),
  )
}
