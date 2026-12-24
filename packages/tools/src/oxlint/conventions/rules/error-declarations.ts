import { defineRule, type ESTree, type Scope } from '@oxlint/plugins'

import { backendUnitSource, productionBackendSource } from '../../backend-source.ts'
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

const isText = (node: ESTree.Expression): boolean => {
  if (node.type === 'TSAsExpression' || node.type === 'TSSatisfiesExpression') {
    return isText(node.expression)
  }

  return node.type === 'Literal' || node.type === 'TemplateLiteral'
}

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

    if (productionBackendSource(path) === undefined) {
      return {}
    }

    const inUnit = backendUnitSource(path) !== undefined

    const checkConstruction = (node: ESTree.NewExpression | ESTree.CallExpression) => {
      if (inUnit && node.callee.type === 'Identifier' && genericErrors.has(node.callee.name)) {
        context.report({ node, messageId: 'generic', data: { name: node.callee.name } })
      }
    }

    const namesText = (node: ESTree.Expression) => {
      if (node.type !== 'Identifier') {
        return false
      }

      let scope: Scope | null = context.sourceCode.getScope(node)

      while (scope !== null) {
        const variable = scope.set.get(node.name)

        if (variable !== undefined) {
          return variable.defs.some(
            definition =>
              definition.node.type === 'VariableDeclarator' &&
              definition.node.id.type === 'Identifier' &&
              definition.node.init !== null &&
              isText(definition.node.init),
          )
        }

        scope = scope.upper
      }

      return false
    }

    return {
      NewExpression: checkConstruction,
      CallExpression(node) {
        checkConstruction(node)

        const [failure] = node.arguments

        if (
          memberPath(node.callee) === 'Effect.fail' &&
          failure !== undefined &&
          failure.type !== 'SpreadElement' &&
          (isText(failure) || namesText(failure))
        ) {
          context.report({ node: failure, messageId: 'generic', data: { name: 'string' } })
        }
      },
      ClassDeclaration(node) {
        const untyped =
          node.superClass !== null && untypedBases.has(baseName(node.superClass) ?? '')

        if (inUnit && untyped && node.superClass !== null) {
          context.report({ node: node.superClass, messageId: 'schema' })
        }
      },
    }
  },
})
