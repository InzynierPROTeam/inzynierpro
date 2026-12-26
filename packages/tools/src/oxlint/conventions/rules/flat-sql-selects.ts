import { defineRule } from '@oxlint/plugins'

import { sqlRuntimeSource } from '../../backend-source.ts'
import { normalizedPath } from './path.ts'
import { isSqlTag } from './sql-tag.ts'

const adapterFile =
  /\/packages\/backend\/src\/(?:(?:modules|workflows)\/[^/]+\/infrastructure\/(?:[^/]+\/)*(?:Sql[A-Z][A-Za-z0-9]*|[A-Z][A-Za-z0-9]*Statements)|runtime\/database\/Transaction)\.ts$/

const jsonConstruction =
  /\b(?:jsonb?_build_(?:object|array)|jsonb?_agg|jsonb?_object_agg|array_agg|row_to_json|to_jsonb?)\s*\(/i

export const flatSqlSelectsRule = defineRule({
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Select flat columns in PostgreSQL adapters and assemble nested objects in TypeScript.',
    },
    schema: [],
    messages: {
      nested:
        'Select flat columns and assemble nested objects and arrays in TypeScript after decoding the rows; keep JSON object/array construction out of SQL.',
    },
  },
  create(context) {
    if (
      !adapterFile.test(normalizedPath(context.filename)) &&
      sqlRuntimeSource(context.filename) === undefined
    ) {
      return {}
    }

    return {
      TaggedTemplateExpression(node) {
        if (!isSqlTag(node.tag)) {
          return
        }

        if (node.quasi.quasis.some(quasi => jsonConstruction.test(quasi.value.raw))) {
          context.report({ node, messageId: 'nested' })
        }
      },
    }
  },
})
