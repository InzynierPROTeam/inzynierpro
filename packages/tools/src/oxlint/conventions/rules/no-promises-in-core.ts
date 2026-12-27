import { defineRule, type ESTree } from '@oxlint/plugins'

import { productionBackendSource, type BackendLayer } from '../../backend-source.ts'

const effectLayers: ReadonlyArray<BackendLayer> = [
  'domain',
  'application',
  'ports',
  'http',
  'mcp',
  'jobs',
  'shared-mapper',
]

const promiseTypes = new Set(['Promise', 'PromiseLike'])

export const noPromisesInCoreRule = defineRule({
  meta: {
    type: 'problem',
    docs: { description: 'Module code outside its adapters composes Effects, not Promises.' },
    schema: [],
    messages: {
      promise:
        'Use Effect here. An adapter in infrastructure/ wraps a Promise API with Effect.tryPromise.',
    },
  },
  create(context) {
    const layer = productionBackendSource(context.filename)?.layer

    if (layer === undefined || !effectLayers.includes(layer)) {
      return {}
    }

    const report = (node: ESTree.Node) => context.report({ node, messageId: 'promise' })

    const checkFunction = (node: ESTree.Function | ESTree.ArrowFunctionExpression) => {
      if (node.async) {
        report(node)
      }
    }

    return {
      FunctionDeclaration: checkFunction,
      FunctionExpression: checkFunction,
      ArrowFunctionExpression: checkFunction,
      AwaitExpression: report,
      ForOfStatement(node) {
        if (node.await) {
          report(node)
        }
      },
      NewExpression(node) {
        if (node.callee.type === 'Identifier' && node.callee.name === 'Promise') {
          report(node)
        }
      },
      MemberExpression(node) {
        if (node.object.type === 'Identifier' && node.object.name === 'Promise') {
          report(node)
        }
      },
      TSTypeReference(node) {
        if (node.typeName.type === 'Identifier' && promiseTypes.has(node.typeName.name)) {
          report(node)
        }
      },
    }
  },
})
