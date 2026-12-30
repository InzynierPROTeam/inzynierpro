import { expect } from '@effect/vitest'
import { Effect, Match, Predicate, SchemaAST, String } from 'effect'
import * as editorialWork from '~backend/database/tables/editorial-work.js'
import * as gamification from '~backend/database/tables/gamification.js'
import * as identity from '~backend/database/tables/identity.js'
import * as learningContent from '~backend/database/tables/learning-content.js'
import * as learning from '~backend/database/tables/learning.js'
import * as materialUpdates from '~backend/database/tables/material-updates.js'
import * as mockExams from '~backend/database/tables/mock-exams.js'
import { notifications } from '~backend/database/tables/notifications.js'
import * as oralStudy from '~backend/database/tables/oral-study.js'
import * as preparation from '~backend/database/tables/preparation.js'
import * as qualifications from '~backend/database/tables/qualifications.js'
import { searchEntries } from '~backend/database/tables/search.js'
import * as sources from '~backend/database/tables/sources.js'
import * as staff from '~backend/database/tables/staff.js'
import * as storage from '~backend/database/tables/storage.js'
import * as submissions from '~backend/database/tables/submissions.js'
import * as writtenStudy from '~backend/database/tables/written-study.js'
import * as Table from '~backend/runtime/database/Table.js'
import { jobQueueTable } from '~backend/runtime/jobs/JobQueue.js'
import { columnDefinitions, tableNames } from '~backend/testing/DatabaseCatalogueStatements.js'
import { integration } from '~backend/testing/SharedApi.js'

const definitions = [
  ...Object.values(editorialWork),
  ...Object.values(gamification),
  ...Object.values(identity),
  ...Object.values(learning),
  ...Object.values(learningContent),
  ...Object.values(materialUpdates),
  ...Object.values(mockExams),
  notifications,
  ...Object.values(oralStudy),
  ...Object.values(preparation),
  ...Object.values(qualifications),
  searchEntries,
  ...Object.values(sources),
  ...Object.values(staff),
  ...Object.values(storage),
  ...Object.values(submissions),
  ...Object.values(writtenStudy),
].map(Table.definitionOf)

const libraryTables = new Set([
  'effect_sql_migrations',
  jobQueueTable,
  `${jobQueueTable}_migrations`,
])

const views = new Set([
  'editorial_revisions',
  'question_revision_contents',
  'available_written_questions',
  'available_oral_questions',
  'available_knowledge_checks',
])

const encodedTypesByColumnType = new Map([
  ['uuid', ['string']],
  ['date', ['string']],
  ['text', ['string']],
  ['tsvector', ['string']],
  ['smallint', ['number']],
  ['integer', ['number']],
  ['double precision', ['number']],
  ['boolean', ['boolean']],
  ['bigint', ['string']],
  ['jsonb', ['json']],
  ['timestamp with time zone', ['Declaration', 'string']],
])

const encodedTypes = (ast: SchemaAST.AST): ReadonlyArray<string> =>
  Match.value(ast).pipe(
    Match.tag('Union', union => union.types.flatMap(encodedTypes)),
    Match.tag('Literal', ({ literal }) => [Predicate.isString(literal) ? 'string' : 'number']),
    Match.tag('String', () => ['string']),
    Match.tag('Number', () => ['number']),
    Match.tag('Boolean', () => ['boolean']),
    Match.orElse(({ _tag }) => [_tag]),
  )

const describeColumn = (types: ReadonlyArray<string>, isNullable: boolean) => ({
  types: [...new Set(types)].toSorted(),
  isNullable,
})

const migratedColumns = Effect.suspend(() => columnDefinitions(definitions.map(({ name }) => name)))

integration('table definitions', it => {
  it.effect('match the migrated columns', () =>
    Effect.gen(function* () {
      const columns = yield* migratedColumns

      const migrated = Object.fromEntries(
        columns.map(({ tableName, columnName, dataType, isNullable }) => [
          `${tableName}.${columnName}`,
          describeColumn(
            encodedTypesByColumnType.get(dataType) ?? [dataType],
            !views.has(tableName) && isNullable === 'YES',
          ),
        ]),
      )

      const defined = Object.fromEntries(
        definitions.flatMap(({ name, model }) =>
          Object.entries(model.fields).map(([field, schema]) => {
            const column = `${name}.${String.camelToSnake(field)}`
            const types = encodedTypes(SchemaAST.toEncoded(schema.ast))
            const isJson = migrated[column]?.types.includes('json') === true

            return [
              column,
              describeColumn(
                isJson ? ['json'] : types.filter(type => type !== 'Null'),
                !views.has(name) && types.includes('Null'),
              ),
            ]
          }),
        ),
      )

      expect(defined).toEqual(migrated)
    }),
  )

  it.effect('omit from inserts only columns the database fills', () =>
    Effect.gen(function* () {
      const columns = yield* migratedColumns

      const filled = new Set(
        columns.flatMap(({ tableName, columnName, isFilledByDatabase }) =>
          isFilledByDatabase ? [`${tableName}.${columnName}`] : [],
        ),
      )

      const unfilled = definitions.flatMap(({ name, model }) =>
        Object.keys(model.fields).flatMap(field => {
          const column = `${name}.${String.camelToSnake(field)}`

          return field in model.insert.fields || filled.has(column) ? [] : [column]
        }),
      )

      expect(unfilled).toEqual([])
    }),
  )

  it.effect('cover every application table', () =>
    Effect.gen(function* () {
      const tables = yield* tableNames
      const defined = definitions.map(({ name }) => name)

      expect(tables.filter(table => !libraryTables.has(table) && !defined.includes(table))).toEqual(
        [],
      )
      expect(defined.filter(name => !views.has(name) && !tables.includes(name))).toEqual([])
    }),
  )
})
