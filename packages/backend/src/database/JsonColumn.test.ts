import { Option, Schema } from 'effect'
import { Model } from 'effect/schema'
import { expect, test } from 'vitest'

import { nullableJsonColumn } from './json-column.js'

class Row extends Model.Class<Row>('test/database/Row')({
  content: nullableJsonColumn(Schema.Struct({ text: Schema.String })),
}) {}

test('an absent value of a nullable JSON column is stored as SQL NULL', () => {
  const encode = Schema.encodeSync(Row.insert)

  expect(encode({ content: Option.none() })).toEqual({ content: null })
  expect(encode({ content: Option.some({ text: 'Test-only' }) })).toEqual({
    content: '{"text":"Test-only"}',
  })
})
