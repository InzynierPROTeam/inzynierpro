import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import {
  type ReferenceDocumentId,
  standardDocument,
} from '@inzpro/domain/modules/learning-content/reference-document'
import {
  actSyllabusItem,
  standardsSyllabus,
  type SyllabusEditionId,
} from '@inzpro/domain/modules/learning-content/syllabus'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Array as Arr, Context, type DateTime, Effect, Layer, Option } from 'effect'
import { QualificationDirectory } from '~backend/modules/qualifications/public.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { SourceDocument } from '../../domain/SourceModel.js'
import { SyllabusNotFound } from '../../domain/syllabi/SyllabusErrors.js'
import type {
  SyllabusEdition,
  SyllabusInterpretation,
  SyllabusItem,
  SyllabusSeries,
} from '../../domain/syllabi/SyllabusModel.js'
import * as SyllabusReviewRules from '../../domain/syllabi/SyllabusReviewRules.js'
import type { ScopeBase } from '../../domain/syllabi/SyllabusScopeRules.js'
import * as SyllabusScopeRules from '../../domain/syllabi/SyllabusScopeRules.js'
import { EliBuildReader } from '../ports/EliBuildReader.js'
import { PathScopeReader } from '../ports/PathScopeReader.js'
import { SourceReader } from '../ports/SourceReader.js'
import { SyllabusReader } from '../ports/SyllabusReader.js'

export type EditionChange = {
  readonly fromEditionId: DocumentEditionId
  readonly toEditionId: DocumentEditionId
}

export type PlannedScopeVersion = {
  readonly base: Option.Option<ScopeBase>
  readonly sessionIds: ReadonlyArray<ExamSessionId>
  readonly documents: ReadonlyArray<SyllabusScopeRules.ScopeDocument>
}

export type PlannedPathScope = {
  readonly pathId: QualificationPathId
  readonly versions: ReadonlyArray<PlannedScopeVersion>
  readonly documents: ReadonlyArray<SyllabusScopeRules.ScopeDocument>
  readonly addedDocumentIds: ReadonlyArray<ReferenceDocumentId>
  readonly droppedDocumentIds: ReadonlyArray<ReferenceDocumentId>
  readonly editionChanges: ReadonlyArray<EditionChange>
}

export type ReviewedPathName = {
  readonly pathId: QualificationPathId
  readonly chamberName: string
  readonly name: string
}

export type SyllabusReview = {
  readonly edition: SyllabusEdition
  readonly series: SyllabusSeries
  readonly interpretation: Option.Option<SyllabusInterpretation>
  readonly confirmedAt: Option.Option<DateTime.Utc>
  readonly differences: ReadonlyArray<SyllabusReviewRules.SyllabusDifference>
  readonly blockers: ReadonlyArray<SyllabusReviewRules.SyllabusBlocking>
  readonly paths: ReadonlyArray<PlannedPathScope>
  readonly pathNames: ReadonlyArray<ReviewedPathName>
  readonly documents: ReadonlyArray<SourceDocument>
}

export class SyllabusReviews extends Context.Service<
  SyllabusReviews,
  {
    readonly review: (
      editionId: SyllabusEditionId,
    ) => Effect.Effect<SyllabusReview, InfrastructureError | SyllabusNotFound>
  }
>()('backend/sources/SyllabusReviews') {
  static readonly layer = Layer.effect(
    SyllabusReviews,
    Effect.gen(function* () {
      const syllabusReader = yield* SyllabusReader
      const sourceReader = yield* SourceReader
      const eliBuildReader = yield* EliBuildReader
      const pathScopeReader = yield* PathScopeReader
      const qualificationDirectory = yield* QualificationDirectory

      const pathNamesOf = Effect.fnUntraced(function* (pathIds: ReadonlySet<QualificationPathId>) {
        const chambers = new Map(
          (yield* qualificationDirectory.chambers).map(chamber => [chamber.id, chamber.shortName]),
        )

        return (yield* qualificationDirectory.paths).flatMap(path =>
          pathIds.has(path.id)
            ? [
                {
                  pathId: path.id,
                  chamberName: chambers.get(path.generalChamberId) ?? '',
                  name: path.name,
                },
              ]
            : [],
        )
      })

      const documentsOf = Effect.fnUntraced(function* (paths: ReadonlyArray<PlannedPathScope>) {
        const ids = new Set(
          paths.flatMap(path => [
            ...path.versions.flatMap(version =>
              version.documents.map(document => document.documentId),
            ),
            ...path.droppedDocumentIds,
          ]),
        )

        return (yield* Effect.forEach([...ids], id => sourceReader.find(id))).flatMap(
          Option.toArray,
        )
      })

      const buildsOf = Effect.fnUntraced(function* (items: ReadonlyArray<SyllabusItem>) {
        const outcomes = yield* syllabusReader.buildOutcomes(
          items.flatMap(item =>
            item.target.kind === actSyllabusItem ? [item.target.buildId] : [],
          ),
        )

        const states = new Map<
          EliBuildId,
          SyllabusReviewRules.BuildState & {
            readonly documentId: Option.Option<ReferenceDocumentId>
          }
        >()

        for (const outcome of outcomes) {
          const edition = Option.isSome(outcome.editionId)
            ? yield* sourceReader.edition(outcome.editionId.value)
            : Option.none()

          const published = Option.exists(edition, ({ publishedAt }) => Option.isSome(publishedAt))

          const openWarnings =
            Option.isSome(outcome.editionId) && !published
              ? yield* eliBuildReader.hasOpenWarning(outcome.editionId.value, Option.none())
              : false

          states.set(outcome.buildId, {
            failed: outcome.failed,
            editionId: outcome.editionId,
            documentId: outcome.documentId,
            published,
            openWarnings,
          })
        }

        return states
      })

      const currentEditionOf = Effect.fnUntraced(function* (documentId: ReferenceDocumentId) {
        return Option.flatMap(
          yield* sourceReader.find(documentId),
          document => document.currentEditionId,
        )
      })

      const basesOf = Effect.fnUntraced(function* (
        pathId: QualificationPathId,
        sessionIds: ReadonlyArray<ExamSessionId>,
      ) {
        const sessions = sessionIds.length === 0 ? [Option.none()] : sessionIds.map(Option.some)

        const applied = yield* Effect.forEach(sessions, sessionId =>
          Effect.map(pathScopeReader.appliedVersion(pathId, sessionId), base => ({
            sessionId,
            base,
          })),
        )

        return Object.values(
          Arr.groupBy(applied, ({ base }) =>
            Option.match(base, { onNone: () => 'none', onSome: ({ id }): string => id }),
          ),
        ).map(group => ({
          base: group[0].base,
          sessionId: group[0].sessionId,
          sessionIds: group.flatMap(({ sessionId }) => Option.toArray(sessionId)),
        }))
      })

      const planVersion = Effect.fnUntraced(function* (
        pathId: QualificationPathId,
        listed: ReadonlyArray<SyllabusScopeRules.ScopeDocument>,
        series: SyllabusSeries,
        sessionId: Option.Option<ExamSessionId>,
      ) {
        const applying = yield* pathScopeReader.applying(pathId, sessionId)
        const listedIds = new Set(listed.map(document => document.documentId))

        const carried = applying.filter(
          document =>
            !listedIds.has(document.documentId) &&
            (document.kind === standardDocument) !== (series.kind === standardsSyllabus),
        )

        const previous = applying.map(({ kind: _kind, ...document }) => document)

        const documents = SyllabusScopeRules.merge(previous, [
          ...listed,
          ...carried.map(({ kind: _kind, ...document }) => document),
        ])

        const earlier = new Map(previous.map(document => [document.documentId, document]))
        const staying = new Set(documents.map(document => document.documentId))
        const editionChanges: Array<EditionChange> = []

        for (const document of documents) {
          const before = earlier.get(document.documentId)

          if (before === undefined || Option.isNone(document.editionId)) {
            continue
          }

          const from = Option.isSome(before.editionId)
            ? before.editionId
            : yield* currentEditionOf(document.documentId)

          if (Option.isSome(from) && from.value !== document.editionId.value) {
            editionChanges.push({
              fromEditionId: from.value,
              toEditionId: document.editionId.value,
            })
          }
        }

        return {
          documents,
          addedDocumentIds: documents
            .map(document => document.documentId)
            .filter(id => !earlier.has(id)),
          droppedDocumentIds: previous
            .map(document => document.documentId)
            .filter(id => !staying.has(id)),
          editionChanges,
        }
      })

      const planPath = Effect.fnUntraced(function* (
        pathId: QualificationPathId,
        listed: ReadonlyArray<SyllabusScopeRules.ScopeDocument>,
        series: SyllabusSeries,
        edition: SyllabusEdition,
      ) {
        const versions = yield* Effect.forEach(
          yield* basesOf(pathId, edition.sessionIds),
          ({ base, sessionId, sessionIds }) =>
            Effect.map(planVersion(pathId, listed, series, sessionId), planned => ({
              ...planned,
              base,
              sessionIds,
            })),
        )

        return {
          pathId,
          versions,
          documents: versions[0]?.documents ?? [],
          addedDocumentIds: Arr.dedupe(versions.flatMap(version => version.addedDocumentIds)),
          droppedDocumentIds: Arr.dedupe(versions.flatMap(version => version.droppedDocumentIds)),
          editionChanges: Arr.dedupeWith(
            versions.flatMap(version => version.editionChanges),
            (first, second) =>
              first.fromEditionId === second.fromEditionId &&
              first.toEditionId === second.toEditionId,
          ),
        } satisfies PlannedPathScope
      })

      const review = Effect.fnUntraced(function* (editionId: SyllabusEditionId) {
        const edition = yield* syllabusReader.findEdition(editionId)

        if (Option.isNone(edition)) {
          return yield* new SyllabusNotFound()
        }

        const series = yield* syllabusReader.findSeries(edition.value.seriesId)

        if (Option.isNone(series)) {
          return yield* new SyllabusNotFound()
        }

        const interpretation = yield* syllabusReader.latestInterpretation(editionId)
        const reading = yield* syllabusReader.reading(editionId)

        const items = Option.match(interpretation, {
          onNone: () => [],
          onSome: value => value.items,
        })

        const builds = yield* buildsOf(items)

        const confirmed = Option.isSome(interpretation)
          ? yield* syllabusReader.latestConfirmedInterpretation(
              series.value.id,
              interpretation.value.id,
            )
          : Option.none()

        const baseline =
          Option.isNone(confirmed) && Option.isSome(edition.value.previousEditionId)
            ? yield* syllabusReader.latestInterpretation(edition.value.previousEditionId.value)
            : confirmed

        const currentEditions = new Map<ReferenceDocumentId, Option.Option<DocumentEditionId>>()

        for (const item of items) {
          if (item.target.kind !== actSyllabusItem) {
            currentEditions.set(
              item.target.documentId,
              yield* currentEditionOf(item.target.documentId),
            )
          }
        }

        const blockers = SyllabusReviewRules.blockers(
          interpretation,
          reading,
          builds,
          currentEditions,
        )

        const referenceOf = (item: SyllabusItem) => {
          if (item.target.kind !== actSyllabusItem) {
            const { documentId } = item.target

            return Option.some({
              documentId,
              editionId: currentEditions.get(documentId) ?? Option.none<DocumentEditionId>(),
            })
          }

          return Option.flatMap(
            Option.fromUndefinedOr(builds.get(item.target.buildId)),
            ({ documentId, editionId: builtEditionId }) =>
              Option.map(documentId, value => ({ documentId: value, editionId: builtEditionId })),
          )
        }

        const listed = SyllabusScopeRules.withRemovedPaths(
          SyllabusScopeRules.listedByPath(items, referenceOf),
          Option.match(confirmed, { onNone: () => [], onSome: value => value.items }),
        )

        const paths = yield* Effect.forEach([...listed], ([pathId, documents]) =>
          planPath(pathId, documents, series.value, edition.value),
        )

        return {
          edition: edition.value,
          series: series.value,
          interpretation,
          confirmedAt: Option.isSome(interpretation)
            ? yield* syllabusReader.confirmedAt(interpretation.value.id)
            : Option.none(),
          differences: SyllabusReviewRules.differences(
            Option.match(baseline, { onNone: () => [], onSome: value => value.items }),
            items,
          ),
          blockers,
          paths,
          pathNames: yield* pathNamesOf(new Set(paths.map(path => path.pathId))),
          documents: yield* documentsOf(paths),
        } satisfies SyllabusReview
      })

      return SyllabusReviews.of({ review: Effect.fn('Sources.SyllabusReviews.review')(review) })
    }),
  )
}
