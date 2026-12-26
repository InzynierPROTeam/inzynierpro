import { readdirSync, readFileSync } from 'node:fs'

import { defineRule, type ESTree } from '@oxlint/plugins'

import { sqlRuntimeSource } from '../../backend-source.ts'
import { memberPath } from './member-path.ts'
import { normalizedPath } from './path.ts'
import { isSqlTag } from './sql-tag.ts'

const adapterFile =
  /\/packages\/backend\/src\/(?:modules|workflows)\/[^/]+\/infrastructure\/(?:[^/]+\/)*(?:Sql[A-Z][A-Za-z0-9]*(?:Reader|Repository)|([A-Z][A-Za-z0-9]*Statements))\.ts$/

const migrations = new URL('../../../../../backend/src/database/migrations/', import.meta.url)

const createdRelations = /CREATE (?:OR REPLACE )?(?:TABLE|VIEW) (?:IF NOT EXISTS )?([a-z_]+)/g

const relationNames = readdirSync(migrations).flatMap(file =>
  Array.from(
    readFileSync(new URL(file, migrations), 'utf8').matchAll(createdRelations),
    match => match[1] ?? '',
  ),
)

const literalRelation = new RegExp(
  `\\b(?:FROM|JOIN|INTO|UPDATE)\\s+(?:${relationNames.join('|')})\\b`,
  'i',
)

const sharedTables = new Set([
  'contentAssets',
  'referenceDocuments',
  'documentEditions',
  'districtChambers',
  'generalChambers',
  'examSessions',
  'qualificationPaths',
  'specializations',
])

const transactionHook = 'afterCommit'

const singleRow = new Set(['SqlSchema.findOne', 'SqlSchema.findOneOption'])

const byId =
  /^\s*SELECT\s+\?\s+FROM\s+\?\s+WHERE\s+\?\s*=\s*\?(?:\s+AND\s+\?\s*(?:=|IN)\s*\?)?(?:\s+LIMIT\s+1)?\s*;?\s*$/i

const sharedLookup = (
  node: ESTree.TaggedTemplateExpression,
  text: string,
  tables: ReadonlySet<string>,
) => {
  if (!byId.test(text)) {
    return false
  }

  const execute = node.parent

  if (
    execute.type !== 'ArrowFunctionExpression' ||
    execute.parent.type !== 'Property' ||
    execute.parent.key.type !== 'Identifier' ||
    execute.parent.key.name !== 'execute'
  ) {
    return false
  }

  const call = execute.parent.parent.parent

  if (call?.type !== 'CallExpression' || !singleRow.has(memberPath(call.callee) ?? '')) {
    return false
  }

  const [, table, column, , filter] = node.quasi.expressions

  return (
    table?.type === 'Identifier' &&
    tables.has(table.name) &&
    column !== undefined &&
    memberPath(column) === table.name + '.id' &&
    (filter === undefined || memberPath(filter) === table.name + '.mediaType')
  )
}

const decoders = new Set(['decodeUnknownEffect', 'decodeUnknownSync'])

const isSqlClient = (init: ESTree.Expression | null) =>
  init?.type === 'YieldExpression' &&
  init.argument !== null &&
  init.argument !== undefined &&
  memberPath(init.argument) === 'SqlClient.SqlClient'

export const typedSqlRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description:
        'Write SQL in statements files, through table definitions and SqlSchema or SqlResolver.',
    },
    schema: [],
    messages: {
      sharedById:
        'Use SqlResolver.findById in make<Topic>Lookups for shared reference data. Preserve any media type filter.',
      outsideStatements: 'Declare this query in a <Topic>Statements.ts file and compose it here.',
      composedOutside:
        'A reader or repository only passes the SqlClient on. Build the query in a statements file.',
      literalRelation:
        'Interpolate the table or view definition from ~backend/database/tables instead of writing its name.',
      uncheckedType:
        'sql<Type> asserts the rows without checking them. Declare the Result schema of an SqlSchema query.',
      manualDecoding: 'Let SqlSchema or SqlResolver decode the rows.',
      directExecution: 'Run the query through SqlSchema or SqlResolver.',
    },
  },
  create(context) {
    const match = normalizedPath(context.filename).match(adapterFile)
    const runtime = sqlRuntimeSource(context.filename)

    if (match === null && runtime === undefined) {
      return {}
    }

    const inStatements = match?.[1] !== undefined || runtime?.name.endsWith('Statements') === true

    const tables = new Set(sharedTables)

    const passedOn = (identifier: ESTree.Node) => {
      const parent = identifier.parent

      if (parent?.type === 'CallExpression') {
        return parent.callee !== identifier
      }

      return (
        parent?.type === 'MemberExpression' &&
        parent.property.type === 'Identifier' &&
        parent.property.name === transactionHook
      )
    }

    return {
      ImportDeclaration(node) {
        if (!node.source.value.includes('/database/tables/')) {
          return
        }

        for (const specifier of node.specifiers) {
          if (
            specifier.type === 'ImportSpecifier' &&
            specifier.imported.type === 'Identifier' &&
            sharedTables.has(specifier.imported.name)
          ) {
            tables.add(specifier.local.name)
          }
        }
      },
      VariableDeclarator(node) {
        if (inStatements || !isSqlClient(node.init)) {
          return
        }

        for (const variable of context.sourceCode.getDeclaredVariables(node)) {
          for (const { identifier } of variable.references) {
            if (identifier !== node.id && !passedOn(identifier)) {
              context.report({ node: identifier, messageId: 'composedOutside' })
            }
          }
        }
      },
      TaggedTemplateExpression(node) {
        if (!isSqlTag(node.tag)) {
          return
        }

        if (!inStatements) {
          context.report({ node, messageId: 'outsideStatements' })

          return
        }

        if (node.typeArguments) {
          context.report({ node, messageId: 'uncheckedType' })
        }

        const text = node.quasi.quasis.map(quasi => quasi.value.raw).join('?')

        if (sharedLookup(node, text, tables)) {
          context.report({ node, messageId: 'sharedById' })
        }

        if (literalRelation.test(text)) {
          context.report({ node, messageId: 'literalRelation' })
        }
      },
      YieldExpression(node) {
        let executed: ESTree.Node | null | undefined = node.argument

        while (executed?.type === 'CallExpression' && executed.callee.type === 'MemberExpression') {
          executed = executed.callee.object
        }

        if (executed?.type === 'TaggedTemplateExpression' && isSqlTag(executed.tag)) {
          context.report({ node, messageId: 'directExecution' })
        }
      },
      MemberExpression(node) {
        if (node.property.type === 'Identifier' && decoders.has(node.property.name)) {
          context.report({ node, messageId: 'manualDecoding' })
        }
      },
    }
  },
})
