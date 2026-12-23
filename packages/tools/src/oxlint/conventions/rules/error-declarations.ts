import { defineRule, type ESTree } from '@oxlint/plugins'

import { backendUnitSource } from '../../backend-source.ts'
import { memberPath } from './member-path.ts'
import { normalizedPath } from './path.ts'

const contractErrors = /\/packages\/api-contracts\/src\/(?:[^/]+\/)*errors(?:\.ts|\/[^/]+\.ts)$/
const untypedBases = new Set(['Error', 'Data.Error', 'Data.TaggedError'])

const genericErrors = new Set([
  'AggregateError',
  'Error',
  'RangeError',
  'ReferenceError',
  'SyntaxError',
  'TypeError',
])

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
      generic:
        'A plain {{name}} says nothing a caller can react to. Fail with a Schema.TaggedError.',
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

    const checkConstruction = (node: ESTree.NewExpression | ESTree.CallExpression) => {
      if (node.callee.type === 'Identifier' && genericErrors.has(node.callee.name)) {
        context.report({ node, messageId: 'generic', data: { name: node.callee.name } })
      }
    }

    return {
      NewExpression: checkConstruction,
      CallExpression: checkConstruction,
      ClassDeclaration(node) {
        if (node.superClass !== null && untypedBases.has(baseName(node.superClass) ?? '')) {
          context.report({ node: node.superClass, messageId: 'schema' })
        }
      },
    }
  },
})
