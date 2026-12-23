import { defineRule, type ESTree } from '@oxlint/plugins'

import { backendUnitSource } from '../../backend-source.ts'
import { memberPath } from './member-path.ts'
import { normalizedPath } from './path.ts'

const contractErrors = /\/packages\/api-contracts\/src\/(?:[^/]+\/)*errors\.ts$/
const untypedBases = new Set(['Error', 'Data.Error', 'Data.TaggedError'])

const baseName = (node: ESTree.Expression) =>
  memberPath(node.type === 'CallExpression' ? node.callee : node)

export const errorDeclarationsRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description: 'Declare errors as Schema.TaggedError and keep causes out of contract errors.',
    },
    schema: [],
    messages: {
      schema: 'Declare the error with Schema.TaggedError so that it has a checked shape.',
      cause:
        'A contract error reaches the client, so it carries no cause. Log the cause on the server.',
    },
  },
  create(context) {
    const path = normalizedPath(context.filename)

    if (contractErrors.test(path)) {
      return {
        Property(node) {
          if (node.key.type === 'Identifier' && node.key.name === 'cause') {
            context.report({ node, messageId: 'cause' })
          }
        },
      }
    }

    const source = backendUnitSource(path)

    if (source === undefined || source.legacy || source.test !== undefined || source.testing) {
      return {}
    }

    return {
      ClassDeclaration(node) {
        if (node.superClass !== null && untypedBases.has(baseName(node.superClass) ?? '')) {
          context.report({ node: node.superClass, messageId: 'schema' })
        }
      },
    }
  },
})
