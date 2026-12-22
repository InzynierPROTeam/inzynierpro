import { Redacted } from 'effect'
import { describe, expect, it } from 'vitest'

import {
  databaseNameOf,
  templateNameOf,
  withDatabaseName,
  workerDatabaseNameOf,
} from './database-url.js'

const url = Redacted.make('postgresql://someone:secret@127.0.0.1:5433/inzpro_test')

describe('test database names', () => {
  it('derives the template and each worker database from the configured one', () => {
    expect(databaseNameOf(url)).toBe('inzpro_test')
    expect(templateNameOf(url)).toBe('inzpro_test_template')
    expect(workerDatabaseNameOf(url, '3')).toBe('inzpro_test_3')
  })

  it('keeps the server and the credentials when it names another database', () => {
    expect(Redacted.value(withDatabaseName(url, 'inzpro_test_3'))).toBe(
      'postgresql://someone:secret@127.0.0.1:5433/inzpro_test_3',
    )
  })
})
