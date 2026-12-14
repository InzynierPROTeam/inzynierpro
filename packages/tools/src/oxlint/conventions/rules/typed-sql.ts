import { readdirSync, readFileSync } from 'node:fs'

import { defineRule, type ESTree } from '@oxlint/plugins'

import { normalizedPath } from './path.ts'
import { isSqlTag } from './sql-tag.ts'

const adapterFile =
  /\/apps\/api\/src\/modules\/[^/]+\/infrastructure\/(?:[^/]+\/)*[^/]+\.(reader|repository|statements)\.postgres\.ts$/

const statementsRole = 'statements'

const migrations = new URL('../../../../../../apps/api/src/migrations/', import.meta.url)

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

const decoders = new Set(['decodeUnknownEffect', 'decodeUnknownSync'])

export const typedSqlRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description:
        'Write SQL in statements files, through table definitions and SqlSchema or SqlResolver.',
    },
    schema: [],
    messages: {
      outsideStatements:
        'Declare this query in a <topic>.statements.postgres.ts file and compose it here.',
      literalRelation:
        'Interpolate the table or view definition from ~api/database/tables instead of writing its name.',
      uncheckedType:
        'sql<Type> asserts the rows without checking them. Declare the Result schema of an SqlSchema query.',
      manualDecoding: 'Let SqlSchema or SqlResolver decode the rows.',
      directExecution: 'Run the query through SqlSchema or SqlResolver.',
    },
  },
  create(context) {
    const role = normalizedPath(context.filename).match(adapterFile)?.[1]

    if (role === undefined) {
      return {}
    }

    return {
      TaggedTemplateExpression(node) {
        if (!isSqlTag(node.tag)) {
          return
        }

        if (role !== statementsRole) {
          context.report({ node, messageId: 'outsideStatements' })

          return
        }

        if (node.typeArguments) {
          context.report({ node, messageId: 'uncheckedType' })
        }

        const text = node.quasi.quasis.map(quasi => quasi.value.raw).join('?')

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
