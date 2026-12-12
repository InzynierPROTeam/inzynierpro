import { Schema } from 'effect'
import { describe, expect, test } from 'vitest'

import english from '../../messages/en.json' with { type: 'json' }
import polish from '../../messages/pl.json' with { type: 'json' }

const MessageGroup = Schema.Record(Schema.String, Schema.Json)

type MessageGroup = typeof MessageGroup.Type

const englishMessages = Schema.decodeSync(MessageGroup)(english)

const polishMessages = Schema.decodeSync(MessageGroup)(polish)

const keysOf = (group: MessageGroup, prefix = ''): ReadonlyArray<string> =>
  Object.entries(group).flatMap(([key, value]) =>
    Schema.is(MessageGroup)(value) ? keysOf(value, `${prefix}${key}.`) : [`${prefix}${key}`],
  )

const placeholdersOf = (value: Schema.Json | undefined) =>
  new Set([...JSON.stringify(value).matchAll(/\{(\w+)\}/g)].map(match => match[0]))

describe('messages', () => {
  test('Polish and English have the same keys', () => {
    expect(new Set(keysOf(englishMessages))).toEqual(new Set(keysOf(polishMessages)))
  })

  test.each(Object.keys(polishMessages))(
    'both languages use the same placeholders in %s',
    section => {
      expect(placeholdersOf(englishMessages[section])).toEqual(
        placeholdersOf(polishMessages[section]),
      )
    },
  )
})
