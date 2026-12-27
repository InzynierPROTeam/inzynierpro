import { oralExamAccess, writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import { Array as Arr, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapCursorPage } from '~backend/runtime/database/CursorPagination.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { MaterialUpdateReader } from '../../application/ports/MaterialUpdateReader.js'
import { makeMaterialUpdateReadStatements } from './MaterialUpdateReadStatements.js'

export const layer = Layer.effect(
  MaterialUpdateReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeMaterialUpdateReadStatements(sql)

    return MaterialUpdateReader.of({
      questionEvents: Effect.fn('MaterialUpdates.SqlMaterialUpdateReader.questionEvents')(
        function* (pathId, window) {
          const request = { pathId, from: window.from, until: window.until }
          const written = yield* statements.findWrittenEvents(request)
          const oral = yield* statements.findOralEvents(request)

          return { written, oral }
        },
        InfrastructureError.wrap('MaterialUpdateReader'),
      ),
      scopeChanges: Effect.fn('MaterialUpdates.SqlMaterialUpdateReader.scopeChanges')(function* (
        pathId,
        window,
      ) {
        const rows = yield* statements.findScopeChanges({
          pathId,
          from: window.from,
          until: window.until,
        })

        return Object.values(Arr.groupBy(rows, (row): string => row.versionId)).map(version => ({
          versionId: version[0].versionId,
          written: version.flatMap(row =>
            row.examPart === writtenExamAccess
              ? [{ questionId: row.questionId, change: row.change }]
              : [],
          ),
          oral: version.flatMap(row =>
            row.examPart === oralExamAccess
              ? [{ questionId: row.questionId, change: row.change }]
              : [],
          ),
        }))
      }, InfrastructureError.wrap('MaterialUpdateReader')),
      studying: Effect.fn('MaterialUpdates.SqlMaterialUpdateReader.studying')(function* (
        pathId,
        versionId,
        userIds,
      ) {
        if (!Arr.isReadonlyArrayNonEmpty(userIds)) {
          return []
        }

        const rows = yield* statements.findStudying({ pathId, versionId, userIds })

        return rows.map(row => row.userId)
      }, InfrastructureError.wrap('MaterialUpdateReader')),
      exists: Effect.fn('MaterialUpdates.SqlMaterialUpdateReader.exists')(function* (
        materialUpdate,
      ) {
        const found = yield* statements.findPathUpdate(materialUpdate)

        return Option.isSome(found)
      }, InfrastructureError.wrap('MaterialUpdateReader')),
      writtenQuestions: Effect.fn('MaterialUpdates.SqlMaterialUpdateReader.writtenQuestions')(
        function* ({ pathId, materialUpdateId }, request) {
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
        },
        InfrastructureError.wrap('MaterialUpdateReader'),
      ),
      oralQuestions: Effect.fn('MaterialUpdates.SqlMaterialUpdateReader.oralQuestions')(function* (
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
      }, InfrastructureError.wrap('MaterialUpdateReader')),
    })
  }),
)
