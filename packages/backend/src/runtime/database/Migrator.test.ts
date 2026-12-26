import { readdirSync, readFileSync } from 'node:fs'

import { expect, test } from '@effect/vitest'
import { xpReasonValues } from '@inzpro/domain/modules/learning-xp/xp-reason'
import { staffAccessItems } from '@inzpro/domain/modules/staff/staff-access-change'
import { staffOperations } from '@inzpro/domain/modules/staff/staff-activity'
import {
  workSourceTypeValues,
  workTargetTypeValues,
} from '@inzpro/domain/modules/work-items/work-item'

const database = new URL('../../database/', import.meta.url)
const read = (path: string) => readFileSync(new URL(path, database), 'utf8')

const sourceFiles = (directory: string) =>
  readdirSync(new URL(`./${directory}/`, database))
    .filter(file => file.endsWith('.ts') && file !== 'index.ts')
    .toSorted()
    .map(file => ({ name: file.slice(0, -'.ts'.length), source: read(`./${directory}/${file}`) }))

const capturedNames = (source: string, statement: RegExp) =>
  [...source.matchAll(statement)].map(([, name]) => name!).toSorted()

const byOwner = (
  entries: ReadonlyArray<{ readonly owner: string; readonly relations: ReadonlyArray<string> }>,
) => Object.fromEntries(entries.map(({ owner, relations }) => [owner, relations]))

const migrationFiles = sourceFiles('migrations')

const relationsByMigration = migrationFiles.map(({ name, source }) => ({
  owner: name.replace(/^\d+_/, '').replaceAll('_', '-'),
  relations: capturedNames(source, /CREATE (?:TABLE|VIEW) (\w+)/g),
}))

const relationsByTableFile = sourceFiles('tables').map(({ name, source }) => ({
  owner: name,
  relations: capturedNames(source, /Table\.make\(\s*'(\w+)'/g),
}))

const checkedValues = (migration: string, table: string, column: string) => {
  const definition = read(`./migrations/${migration}.ts`)
    .split('yield*')
    .find(statement => statement.includes(`CREATE TABLE ${table} (`))

  const list = definition?.match(new RegExp(`CHECK \\(${column} IN \\(([^)]*)\\)`))?.[1] ?? ''

  return capturedNames(list, /'([^']*)'/g)
}

test('migrations are numbered in order without gaps or repeats', () => {
  const numbered = migrationFiles.map(({ name }) => Number(name.split('_')[0]))

  expect(numbered).toEqual(migrationFiles.map((_, index) => index + 1))
})

test('the index loads every migration file under its own name', () => {
  const index = read('./migrations/index.ts')

  const imported = new Map(
    [...index.matchAll(/import (\w+) from '[^']*migrations\/(\w+)\.js'/g)].map(
      ([, variable, file]) => [variable!, file!],
    ),
  )

  const loaded = [...index.matchAll(/'(\w+)': (\w+),/g)].map(([, key, variable]) => [
    key,
    imported.get(variable!),
  ])

  expect(loaded).toEqual(migrationFiles.map(({ name }) => [name, name]))
})

test('each owner defines exactly the tables its migration creates', () => {
  const created = relationsByMigration.filter(({ relations }) => relations.length > 0)

  expect(byOwner(relationsByTableFile)).toEqual(byOwner(created))
})

test('every table is created once', () => {
  const relations = relationsByMigration.flatMap(migration => migration.relations)

  expect(relations).toEqual([...new Set(relations)])
})

test.each([
  ['0003_staff', 'staff_activity', 'operation', staffOperations],
  ['0003_staff', 'staff_access_changes', 'item', staffAccessItems],
  ['0009_gamification', 'xp_events', 'reason', xpReasonValues],
  ['0016_editorial_work', 'work_targets', 'type', workTargetTypeValues],
  ['0016_editorial_work', 'work_sources', 'type', workSourceTypeValues],
] as const)('%s checks every value of %s.%s', (migration, table, column, values) => {
  expect(checkedValues(migration, table, column)).toEqual([...values].toSorted())
})
