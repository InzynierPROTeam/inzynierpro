import { plainText } from '@inzpro/rich-content/rich-content'
import { Array as Arr, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapOffsetPage } from '~backend/database/OffsetPagination.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { EditorialReader } from '../application/EditorialReader.js'
import { makeEditorialStatements } from './EditorialStatements.js'

type EditorialStatements = ReturnType<typeof makeEditorialStatements>

type Body = Effect.Success<ReturnType<EditorialStatements['paginate']>>['data'][number]

const name = (row: Pick<Body, 'oralBody' | 'questionText'>) =>
  Option.match(row.oralBody, {
    onNone: () => Option.getOrElse(row.questionText, () => ''),
    onSome: plainText,
  })

export const layer = Layer.effect(
  EditorialReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeEditorialStatements(sql)

    return EditorialReader.of({
      search: Effect.fn('EditorialReader.search')(function* (filter) {
        const term = filter.search.trim()

        const page = yield* statements.paginate({ term }, filter)

        return mapOffsetPage(page, row => ({ id: row.questionId, type: row.type, name: name(row) }))
      }, InfrastructureError.wrap('EditorialReader')),
      previews: Effect.fn('EditorialReader.previews')(function* (ids, targets) {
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
          questionText: name(row),
          current: row.current,
          oralBody: row.oralBody,
          solution: row.solution,
          answers: answers.filter(a => a.revisionId === row.revisionId),
        }))
      }, InfrastructureError.wrap('EditorialReader')),
    })
  }),
)
