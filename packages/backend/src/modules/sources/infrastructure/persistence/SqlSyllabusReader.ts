import type { SyllabusEditionId } from '@inzpro/domain/modules/learning-content/syllabus'
import { Array, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapOffsetPage } from '~backend/runtime/database/OffsetPagination.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { SyllabusReader } from '../../application/ports/SyllabusReader.js'
import type { SyllabusInterpretation } from '../../domain/syllabi/SyllabusModel.js'
import { makeSyllabusReadStatements } from './SyllabusReadStatements.js'

export const layer = Layer.effect(
  SyllabusReader,
  Effect.gen(function* () {
    const statements = makeSyllabusReadStatements(yield* SqlClient.SqlClient)
    const wrap = InfrastructureError.wrap('SyllabusReader')

    const findAllSeries = statements.findAllSeries()

    const sessionsOf = Effect.fnUntraced(function* (ids: ReadonlyArray<SyllabusEditionId>) {
      const rows = Array.isReadonlyArrayNonEmpty(ids) ? yield* statements.findSessions(ids) : []

      return (editionId: SyllabusEditionId) =>
        rows.filter(row => row.editionId === editionId).map(row => row.examSessionId)
    })

    const withItems = Effect.fnUntraced(function* (
      interpretation: Option.Option<Omit<SyllabusInterpretation, 'items'>>,
    ) {
      if (Option.isNone(interpretation)) {
        return Option.none<SyllabusInterpretation>()
      }

      const { id } = interpretation.value
      const rows = yield* statements.findItems(id)
      const paths = yield* statements.findItemPaths(id)

      return Option.some({
        ...interpretation.value,
        items: rows.map(({ position, ...item }) => ({
          ...item,
          paths: paths
            .filter(path => path.position === position)
            .map(path => ({ pathId: path.qualificationPathId, depth: path.depth })),
        })),
      })
    })

    return SyllabusReader.of({
      series: findAllSeries.pipe(wrap, Effect.withSpan('Sources.SqlSyllabusReader.series')),
      findSeries: Effect.fn('Sources.SqlSyllabusReader.findSeries')(function* (id) {
        return yield* statements.findSeries(id)
      }, wrap),
      editions: Effect.fn('Sources.SqlSyllabusReader.editions')(function* (seriesId, request) {
        const page = yield* statements.paginateEditions(seriesId, request)
        const sessions = yield* sessionsOf(page.data.map(edition => edition.id))

        return mapOffsetPage(page, edition => ({ ...edition, sessionIds: sessions(edition.id) }))
      }, wrap),
      findEdition: Effect.fn('Sources.SqlSyllabusReader.findEdition')(function* (id) {
        const edition = yield* statements.findEdition(id)

        if (Option.isNone(edition)) {
          return Option.none()
        }

        const sessions = yield* sessionsOf([id])

        return Option.some({ ...edition.value, sessionIds: sessions(id) })
      }, wrap),
      latestEditionUntil: Effect.fn('Sources.SqlSyllabusReader.latestEditionUntil')(function* (
        seriesId,
        publishedOn,
      ) {
        return Option.map(
          yield* statements.findLatestEditionUntil({ seriesId, publishedOn }),
          row => row.id,
        )
      }, wrap),
      latestInterpretation: Effect.fn('Sources.SqlSyllabusReader.latestInterpretation')(function* (
        editionId,
      ) {
        return yield* withItems(yield* statements.findLatestInterpretation(editionId))
      }, wrap),
      latestConfirmedInterpretation: Effect.fn(
        'Sources.SqlSyllabusReader.latestConfirmedInterpretation',
      )(function* (seriesId, excluded) {
        return yield* withItems(yield* statements.findLatestConfirmed({ seriesId, excluded }))
      }, wrap),
      reading: Effect.fn('Sources.SqlSyllabusReader.reading')(function* (editionId) {
        return yield* statements.findReading(editionId)
      }, wrap),
      confirmedAt: Effect.fn('Sources.SqlSyllabusReader.confirmedAt')(function* (id) {
        return Option.map(yield* statements.findConfirmation(id), row => row.confirmedAt)
      }, wrap),
      buildOutcomes: Effect.fn('Sources.SqlSyllabusReader.buildOutcomes')(function* (buildIds) {
        if (!Array.isReadonlyArrayNonEmpty(buildIds)) {
          return []
        }

        return (yield* statements.findBuildOutcomes(buildIds)).map(
          ({ failureReason, documentId, ...outcome }) => ({
            ...outcome,
            documentId: Option.fromNullOr(documentId),
            failed: Option.isSome(failureReason),
          }),
        )
      }, wrap),
    })
  }),
)
