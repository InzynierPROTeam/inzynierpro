import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { SectionPosition } from '@inzpro/domain/modules/learning-content/document-section-address'
import { EliUnitCount, type EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import { readEliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { Effect, Option } from 'effect'
import { offsetWindow, type OffsetPageRequest } from '~api/lib/offset-pagination.js'

import { commonSiblingPositions, compareEliSections } from '../domain/eli-build.rules.js'
import { UnknownEliBuild } from '../domain/errors.js'
import { EliBuildReader } from './eli-build.reader.js'
import { ReferenceDocumentReader } from './reference-document.reader.js'
import { requireEdition, unresolvedEditionWarnings } from './source-edition.query.js'
import { SourceReader } from './source.reader.js'

const compareEditionReview = Effect.fn('LearningContent.compareEditionReview')(function* (
  editionId: DocumentEditionId,
  buildId: EliBuildId,
) {
  const eliBuildReader = yield* EliBuildReader
  const referenceDocumentReader = yield* ReferenceDocumentReader
  const build = yield* eliBuildReader.find(buildId)
  const report = Option.flatMap(build, row => row.report)

  if (
    Option.isNone(build) ||
    !Option.contains(build.value.editionId, editionId) ||
    Option.isNone(report)
  ) {
    return yield* new UnknownEliBuild()
  }

  const previous = Option.map(report.value.comparison, comparison => comparison.previousEditionId)

  const sourceReader = yield* SourceReader

  const baseline = Effect.gen(function* () {
    if (Option.isSome(report.value.amendmentBase)) {
      return report.value.amendmentBase
    }

    if (Option.isSome(previous)) {
      const edition = yield* sourceReader.edition(previous.value)

      if (Option.exists(edition, row => Option.isSome(row.publishedAt))) {
        return Option.some(
          yield* referenceDocumentReader.siblingOrderedEditionSections(previous.value),
        )
      }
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
    instructions: report.value.changes ?? [],
    manualInstructions: report.value.warnings.flatMap(warning =>
      Option.isSome(warning.resolutionAddress) && warning.instruction
        ? [{ address: warning.resolutionAddress.value, instruction: warning.instruction }]
        : [],
    ),
    comparisonAvailable:
      Option.isSome(storedBaseline) || (report.value.unitCount === 0 && after.length === 0),
  }
})

export const readEditionReview = Effect.fn('LearningContent.readEditionReview')(function* (
  editionId: DocumentEditionId,
  buildId: EliBuildId,
) {
  const [edition, { after, comparison, comparisonAvailable }] = yield* Effect.all(
    [requireEdition(editionId), compareEditionReview(editionId, buildId)],
    { concurrency: 'unbounded' },
  )

  const warnings = Option.isSome(edition.publishedAt)
    ? []
    : yield* unresolvedEditionWarnings(editionId)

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
    addedCount: comparisonAvailable
      ? Option.some(EliUnitCount.make(comparison.added.length))
      : Option.none(),
    changedCount: comparisonAvailable
      ? Option.some(EliUnitCount.make(comparison.changed.length))
      : Option.none(),
    removedCount: comparisonAvailable
      ? Option.some(EliUnitCount.make(comparison.removed.length))
      : Option.none(),
    warnings,
  }
})

export const listEditionReviewChanges = Effect.fn('LearningContent.listEditionReviewChanges')(
  function* (editionId: DocumentEditionId, buildId: EliBuildId, request: OffsetPageRequest<never>) {
    const { after, before, comparison, buildIdentifier, instructions, manualInstructions } =
      yield* compareEditionReview(editionId, buildId)

    const changedAddresses = new Set(comparison.changed)
    const window = offsetWindow(request)

    const previousUnits = new Map(before.map(unit => [unit.address, unit]))

    const common = new Set(
      after.flatMap(unit => (previousUnits.has(unit.address) ? [unit.address] : [])),
    )

    const beforePositions = commonSiblingPositions(before, common)
    const afterPositions = commonSiblingPositions(after, common)
    const instructionsByAddress = Map.groupBy(instructions, change => change.address)
    const manualInstructionsByAddress = Map.groupBy(manualInstructions, change => change.address)

    return {
      data: after
        .filter(unit => changedAddresses.has(unit.address))
        .slice(window.offset, window.offset + window.limit)
        .map(unit => {
          const earlier = previousUnits.get(unit.address)!

          return {
            before: earlier,
            after: unit,
            beforePosition: SectionPosition.make(beforePositions.get(unit.address)!),
            afterPosition: SectionPosition.make(afterPositions.get(unit.address)!),
            buildIdentifier,
            instructions: instructionsByAddress.get(unit.address) ?? [],
            manualInstructions: [
              ...new Set(
                (manualInstructionsByAddress.get(unit.address) ?? []).map(
                  change => change.instruction,
                ),
              ),
            ],
          }
        }),
      meta: { total: changedAddresses.size, ...window },
    }
  },
)
