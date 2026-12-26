import { Array as Arr, Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapOffsetPage } from '~backend/runtime/database/OffsetPagination.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { EditorialReader } from '../../application/ports/EditorialReader.js'
import { makeEditorialReadStatements } from './EditorialReadStatements.js'

export const layer = Layer.effect(
  EditorialReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeEditorialReadStatements(sql)

    return EditorialReader.of({
      search: Effect.fn('LearningContent.SqlEditorialReader.search')(function* (filter) {
        const term = filter.search.trim()

        const page = yield* statements.paginate({ term }, filter)

        return mapOffsetPage(page, row => ({
          id: row.questionId,
          type: row.type,
          name: row.questionText,
        }))
      }, InfrastructureError.wrap('EditorialReader')),
      previews: Effect.fn('LearningContent.SqlEditorialReader.previews')(function* (ids, targets) {
        if (!ids.length && !targets.length) {
          return []
        }

        const revisions = yield* statements.findPreviewRevisions({ ids, targets })
        const revisionIds = revisions.map(row => row.revisionId)

        if (!Arr.isReadonlyArrayNonEmpty(revisionIds)) {
          return []
        }

        const answers = yield* statements.findAnswers(revisionIds)

        return revisions.map(row => ({
          revisionId: row.revisionId,
          questionId: row.questionId,
          type: row.type,
          questionText: row.questionText,
          current: row.current,
          oralBody: row.oralBody,
          solution: row.solution,
          answers: answers.filter(a => a.revisionId === row.revisionId),
        }))
      }, InfrastructureError.wrap('EditorialReader')),
    })
  }),
)
