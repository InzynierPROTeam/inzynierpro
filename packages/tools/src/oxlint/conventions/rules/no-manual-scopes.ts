import { defineRule, type ESTree } from '@oxlint/plugins'

import { productionUnitSource } from '../../backend-source.ts'
import { memberPath } from './member-path.ts'

const manual = new Set([
  'Layer.build',
  'Layer.buildWithMemoMap',
  'Layer.buildWithScope',
  'Scope.close',
  'Scope.fork',
  'Scope.forkUnsafe',
  'Scope.make',
  'Scope.makeUnsafe',
])

export const noManualScopesRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description: 'Module code leaves the lifetime of resources to Layers and Effect.scoped.',
    },
    schema: [],
    messages: {
      scope:
        'Do not manage a scope by hand. Acquire with Effect.acquireRelease in a Layer, or wrap the use in Effect.scoped.',
    },
  },
  create(context) {
    if (productionUnitSource(context.filename) === undefined) {
      return {}
    }

    const report = (node: ESTree.Node) => context.report({ node, messageId: 'scope' })

    return {
      MemberExpression(node) {
        if (manual.has(memberPath(node) ?? '')) {
          report(node)
        }
      },
      ImportSpecifier(node) {
        const { parent, imported } = node

        if (parent.type !== 'ImportDeclaration' || imported.type !== 'Identifier') {
          return
        }

        const module = /^effect\/(Layer|Scope)$/.exec(parent.source.value)?.[1]

        if (module !== undefined && manual.has(`${module}.${imported.name}`)) {
          report(node)
        }
      },
    }
  },
})
