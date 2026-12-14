import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapCursorPage } from '~api/lib/cursor-pagination.js'

import { toMaterialUpdatesReadError } from '../application/errors.js'
import { MaterialUpdateReader } from '../application/material-update.reader.js'
import { makeMaterialUpdateStatements } from './material-update.statements.postgres.js'

export const MaterialUpdateReaderLive = Layer.effect(
  MaterialUpdateReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeMaterialUpdateStatements(sql)

    return MaterialUpdateReader.of({
      questionEvents: Effect.fn('MaterialUpdateReader.questionEvents')(function* (pathId, window) {
        const request = { pathId, from: window.from, until: window.until }
        const written = yield* statements.findWrittenEvents(request)
        const oral = yield* statements.findOralEvents(request)

        return { written, oral }
      }, toMaterialUpdatesReadError),
      exists: Effect.fn('MaterialUpdateReader.exists')(function* (materialUpdate) {
        const found = yield* statements.findPathUpdate(materialUpdate)

        return Option.isSome(found)
      }, toMaterialUpdatesReadError),
      writtenQuestions: Effect.fn('MaterialUpdateReader.writtenQuestions')(function* (
        { pathId, materialUpdateId },
        request,
      ) {
        const page = yield* statements.paginateWrittenQuestions(
          { pathId, materialUpdateId },
          request,
        )

        return mapCursorPage(page, row => ({
          questionId: row.questionId,
          change: row.change,
          changedAt: row.changedAt,
          isWithdrawn: row.isWithdrawn,
          body: row.body,
          document: { code: row.documentCode, title: row.documentTitle },
        }))
      }, toMaterialUpdatesReadError),
      oralQuestions: Effect.fn('MaterialUpdateReader.oralQuestions')(function* (
        { pathId, materialUpdateId },
        request,
      ) {
        const page = yield* statements.paginateOralQuestions({ pathId, materialUpdateId }, request)

        return mapCursorPage(page, row => ({
          questionId: row.questionId,
          change: row.change,
          changedAt: row.changedAt,
          isWithdrawn: row.isWithdrawn,
          body: row.body,
          category: { id: row.categoryId, name: row.categoryName },
        }))
      }, toMaterialUpdatesReadError),
    })
  }),
)
