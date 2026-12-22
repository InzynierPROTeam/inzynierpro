import { defineRule } from '@oxlint/plugins'

import { backendSource } from '../../backend-source.ts'
import { apiFileRole } from '../../source-role-policy.ts'
import { normalizedPath } from './path.ts'

const sqlTestFolder = /\/packages\/backend\/src\/testing\/legacy\/sql\/([^/]+)$/
const sqlFolder = /\/packages\/backend\/src\/(?:database\/migrations|seed)\//
const offsetPagination = /\/packages\/backend\/src\/database\/OffsetPagination\.ts$/

const sqlClientFile =
  /\/packages\/backend\/src\/(?:database\/Transaction|runtime\/jobs\/JobQueue)\.ts$/

const moduleFolder = /\/src\/(?:modules|workflows)\//

const handlersFile =
  /\/src\/(?:modules|workflows)\/[^/]+\/http\/(?:[^/]+\/)*[A-Za-z0-9]*Handlers\.ts$/

export const testSqlFiles = [
  {
    file: 'DatabaseCatalogue.ts',
    reason:
      'Reads the PostgreSQL catalogue for the path reset and account deletion inventories and the timestamp, updated_at trigger and table definition schema tests; repositories cannot describe the schema or count rows across every table that references a user.',
  },
  {
    file: 'MockExamStatistics.ts',
    reason:
      'Reads the anonymous mock exam statistics, which the application only writes and no repository exposes.',
  },
] as const satisfies ReadonlyArray<{ readonly file: string; readonly reason: string }>

export const backendBoundariesRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description: 'Keep backend SQL in PostgreSQL adapters, migrations and explicit seeds.',
    },
    schema: [],
    messages: {
      sql: 'Keep SQL in a *Statements.ts, Sql*Reader.ts or Sql*Repository.ts file, migration or seed. Tests prepare data through repositories.',
      testSql:
        'SQL in packages/backend/src/testing/legacy/sql/ is allowed only in files listed in testSqlFiles with a reason. Tests prepare data through repositories.',
      filename:
        'Name backend operations <Concept><Role>.ts; transport belongs in the module http/*Handlers.ts.',
    },
  },
  create(context) {
    const filename = normalizedPath(context.filename)

    if (backendSource(filename) === undefined) {
      return {}
    }

    const testSqlFile = sqlTestFolder.exec(filename)?.[1]
    const sqlMessage = testSqlFile === undefined ? 'sql' : 'testSql'

    const { role, driver } = apiFileRole(filename)

    const sqlAllowed =
      offsetPagination.test(filename) ||
      sqlFolder.test(filename) ||
      (driver === 'postgres' &&
        (role === 'reader' || role === 'repository' || role === 'statements')) ||
      testSqlFiles.some(({ file }) => file === testSqlFile)

    const inModule = moduleFolder.test(filename)
    const httpBuilders = new Set<string>()

    return {
      ImportDeclaration(node) {
        for (const specifier of node.specifiers) {
          if (
            node.source.value === 'effect/http-api' &&
            specifier.type === 'ImportSpecifier' &&
            specifier.imported.type === 'Identifier' &&
            specifier.imported.name === 'HttpApiBuilder'
          ) {
            httpBuilders.add(specifier.local.name)
          }
        }

        if (
          !sqlAllowed &&
          !sqlClientFile.test(filename) &&
          (node.source.value === 'effect/sql/SqlClient' ||
            (node.source.value === 'effect/sql' &&
              node.specifiers.some(
                specifier =>
                  specifier.type === 'ImportNamespaceSpecifier' ||
                  (specifier.type === 'ImportSpecifier' &&
                    specifier.imported.type === 'Identifier' &&
                    specifier.imported.name === 'SqlClient'),
              )))
        ) {
          context.report({ node, messageId: sqlMessage })
        }
      },
      CallExpression(node) {
        if (
          inModule &&
          node.callee.type === 'MemberExpression' &&
          node.callee.object.type === 'Identifier' &&
          httpBuilders.has(node.callee.object.name) &&
          node.callee.property.type === 'Identifier' &&
          node.callee.property.name === 'group' &&
          !handlersFile.test(filename)
        ) {
          context.report({ node, messageId: 'filename' })
        }
      },
      TaggedTemplateExpression(node) {
        const first = node.quasi.quasis[0]?.value.raw ?? ''

        if (
          !sqlAllowed &&
          /^\s*(SELECT|INSERT|UPDATE|DELETE|WITH|CREATE|ALTER|DROP|SET\s+TRANSACTION)\b/i.test(
            first,
          )
        ) {
          context.report({ node, messageId: sqlMessage })
        }
      },
    }
  },
})
