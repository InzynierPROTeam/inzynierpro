import { Uuid } from '@inzpro/domain/common/id'
import { QuestionContentRevisionKind } from '@inzpro/domain/modules/learning-content/question-content-revision'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { advisoryLockKey } from '~backend/database/AdvisoryLock.js'
import * as Table from '~backend/database/Table.js'
import { workItems, workSources, workTargets } from '~backend/database/tables/editorial-work.js'
import { editorialRevisions } from '~backend/database/tables/learning-content.js'

const items = workItems.as('w')

const targets = workTargets.as('t')

const questionIdentity = Table.select({ id: editorialRevisions.questionId })

const latestIssue = Table.select(items.pick('id', 'status'))

const insertedItem = Table.select(workItems.pick('id'))

export const makeIntakeStatements = (sql: SqlClient.SqlClient) => ({
  findQuestionIdentity: SqlSchema.findOne({
    Request: Schema.Struct({ kind: QuestionContentRevisionKind, revisionId: Uuid }),
    Result: questionIdentity.Result,
    execute: ({ kind, revisionId }) => sql`
      SELECT ${questionIdentity.columns}
      FROM ${editorialRevisions}
      WHERE ${editorialRevisions.type} = ${kind}
        AND ${editorialRevisions.revisionId} = ${revisionId}
      LIMIT 1
    `,
  }),
  lockIdentity: SqlSchema.void({
    Request: Uuid,
    execute: id =>
      sql`SELECT pg_advisory_xact_lock(hashtextextended(${advisoryLockKey('work-target', id)}, 0))`,
  }),
  lockLatestIssue: SqlSchema.findOneOption({
    Request: Schema.Struct({ type: QuestionContentRevisionKind, targetId: Uuid }),
    Result: latestIssue.Result,
    execute: ({ type, targetId }) => sql`
      SELECT ${latestIssue.columns}
      FROM ${items}
      JOIN ${targets} ON ${items.id} = ${targets.itemId}
      WHERE ${targets.type} = ${type}
        AND ${targets.targetId} = ${targetId}
        AND ${items.kind} = 'question_issue'
      ORDER BY (${items.status} IN ('open', 'in_progress')) DESC, ${items.id} DESC
      LIMIT 1
      FOR UPDATE OF w
    `,
  }),
  addItem: SqlSchema.findOne({
    Request: workItems.insertSchema('kind', 'priority', 'previousId'),
    Result: insertedItem.Result,
    execute: values => sql`
      INSERT INTO ${workItems} ${sql.insert(values)}
      RETURNING ${insertedItem.columns}
    `,
  }),
  addTarget: SqlSchema.void({
    Request: workTargets.insertSchema('itemId', 'type', 'targetId'),
    execute: values => sql`
      INSERT INTO ${workTargets} ${sql.insert(values)}
    `,
  }),
  addSource: SqlSchema.void({
    Request: workSources.insertSchema('itemId', 'type', 'sourceId', 'pathId'),
    execute: values => sql`
      INSERT INTO ${workSources} ${sql.insert(values)}
    `,
  }),
})
