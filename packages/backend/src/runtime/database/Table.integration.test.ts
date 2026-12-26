import { expect } from '@effect/vitest'
import { Effect, Schema } from 'effect'
import { notifications } from '~backend/database/tables/notifications.js'
import { integration } from '~backend/testing/SharedApi.js'
import { tableStatements } from '~backend/testing/TableStatements.js'

import * as Table from './Table.js'

const renamed = notifications.as('n')

const selection = Table.select({
  id: renamed.id,
  recipient: renamed.userId,
  openedAt: Table.nullable(renamed.createdAt),
  count: Table.expression(Schema.Int)`COUNT(*) FILTER (WHERE ${renamed.kind} = ${'badge'})`,
})

const compiled = (statement: { compile: () => readonly [string, ReadonlyArray<unknown>] }) => {
  const [text, parameters] = statement.compile()

  return { text: text.replaceAll(/\s+/g, ' ').trim(), parameters }
}

integration('Table', it => {
  it.effect('selects columns under their aliases and binds the values of expressions', () =>
    Effect.gen(function* () {
      const statements = yield* tableStatements
      const query = compiled(statements.select(selection.columns, renamed))

      expect(query).toEqual({
        text: 'SELECT "n"."id","n"."user_id" AS "recipient","n"."created_at" AS "opened_at",(COUNT(*) FILTER (WHERE "n"."kind" = $1)) AS "count" FROM "notifications" AS "n"',
        parameters: ['badge'],
      })
    }),
  )

  it.effect('names columns for an insert or an upsert without their table', () =>
    Effect.gen(function* () {
      const { id, readAt } = notifications

      const statements = yield* tableStatements

      const query = compiled(
        statements.upsert(notifications, Table.names(id, readAt), Table.assignExcluded(readAt)),
      )

      expect(query.text).toBe(
        'INSERT INTO "notifications" ("id","read_at") ON CONFLICT DO UPDATE SET "read_at" = "excluded"."read_at"',
      )
    }),
  )

  it('keeps the schema of each column, made nullable where asked', () => {
    const row = { id: 'x', recipient: 'x', openedAt: null, count: 1 }

    expect(Object.keys(selection.Result.fields)).toEqual(Object.keys(row))
    expect(Schema.is(selection.Result.fields.openedAt)(null)).toBe(true)
    expect(Table.definitionOf(renamed).name).toBe('notifications')
    expect(Object.keys(notifications.insertSchema('userId', 'kind').fields)).toEqual([
      'userId',
      'kind',
    ])
    expect(Object.keys(notifications.updateSchema('readAt').fields)).toEqual(['readAt'])
    expect(Object.keys(notifications.pick('createdAt', 'id'))).toEqual(['createdAt', 'id'])
  })
})
