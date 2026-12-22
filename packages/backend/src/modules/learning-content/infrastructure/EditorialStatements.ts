import { Uuid } from '@inzpro/domain/common/id'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { offsetQuery } from '~backend/database/OffsetPagination.js'
import * as Table from '~backend/database/Table.js'
import {
  editorialRevisions,
  oralKnowledgeCheckOptions,
  questionAnswers,
} from '~backend/database/tables/learning-content.js'

const catalogueEntry = Table.select(
  editorialRevisions.pick('questionId', 'type', 'questionText', 'oralBody'),
)

const previewRevision = Table.select({
  ...editorialRevisions.pick('questionId', 'revisionId', 'type', 'questionText', 'oralBody'),
  current: Table.expression(Schema.Boolean)`COALESCE(${editorialRevisions.current}, false)`,
  ...editorialRevisions.pick('solution'),
})

const AnswerRecord = Schema.Struct({
  revisionId: Uuid,
  text: Schema.String,
  correct: Schema.Boolean,
})

const SearchFilter = Schema.Struct({ term: Schema.String })

export const makeEditorialStatements = (sql: SqlClient.SqlClient) => {
  const matching = ({ term }: typeof SearchFilter.Encoded) => sql`
    ${editorialRevisions.current}
    AND (
      POSITION(LOWER(${term}) IN LOWER(COALESCE(${editorialRevisions.questionText}, ${editorialRevisions.oralBody}::text))) > 0
      OR ${editorialRevisions.questionId}::text = ${term}
    )
  `

  return {
    paginate: offsetQuery(sql, {
      Request: SearchFilter,
      Result: catalogueEntry.Result,
      sort: {
        columns: { id: editorialRevisions.questionId },
        defaultColumn: 'id',
        uniqueColumn: editorialRevisions.type,
      },
      rows: filter => sql`
        SELECT ${catalogueEntry.columns}
        FROM ${editorialRevisions}
        WHERE ${matching(filter)}
      `,
    }),
    findPreviewRevisions: SqlSchema.findAll({
      Request: Schema.Struct({ ids: Schema.Array(Uuid), targets: Schema.Array(Uuid) }),
      Result: previewRevision.Result,
      execute: ({ ids, targets }) => {
        const byId =
          ids.length > 0 ? sql`${editorialRevisions.revisionId} IN ${sql.in(ids)}` : sql`FALSE`

        const byTarget =
          targets.length > 0
            ? sql`${editorialRevisions.current} AND ${editorialRevisions.questionId} IN ${sql.in(targets)}`
            : sql`FALSE`

        return sql`
          SELECT ${previewRevision.columns}
          FROM ${editorialRevisions}
          WHERE ${byId}
            OR (${byTarget})
        `
      },
    }),
    findAnswers: SqlSchema.findAll({
      Request: Schema.Array(Uuid),
      Result: AnswerRecord,
      execute: revisionIds => sql`
        SELECT ${questionAnswers.questionRevisionId} AS revision_id, ${questionAnswers.text}, ${questionAnswers.isCorrect} AS correct
        FROM ${questionAnswers}
        WHERE ${questionAnswers.questionRevisionId} IN ${sql.in(revisionIds)}
        UNION ALL
        SELECT ${oralKnowledgeCheckOptions.knowledgeCheckRevisionId}, ${oralKnowledgeCheckOptions.text}, ${oralKnowledgeCheckOptions.isCorrect}
        FROM ${oralKnowledgeCheckOptions}
        WHERE ${oralKnowledgeCheckOptions.knowledgeCheckRevisionId} IN ${sql.in(revisionIds)}
      `,
    }),
  }
}
