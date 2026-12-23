import { defineRule, type ESTree } from '@oxlint/plugins'

import { productionBackendSource } from '../../backend-source.ts'
import { memberPath } from './member-path.ts'

const effectfulExports = new Set(['Clock', 'Config', 'ConfigProvider', 'Random'])
const effectfulModules = /^effect\/(?:Clock|Config|ConfigProvider|Random|crypto(?:\/|$))/

const effectfulMembers = new Set([
  'Context.Reference',
  'Context.Service',
  'DateTime.now',
  'DateTime.nowAsDate',
  'DateTime.nowUnsafe',
  'Effect.clockWith',
  'Effect.promise',
  'Effect.sleep',
  'Effect.tryPromise',
  'Math.random',
  'crypto.randomUUID',
  'performance.now',
  'process.env',
])

export const pureDomainRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description:
        'Keep domain code free of the clock, randomness, configuration, promises and services.',
    },
    schema: [],
    messages: {
      impure:
        'domain/ only computes. Take `{{name}}` as an argument from the command that knows it.',
    },
  },
  create(context) {
    if (productionBackendSource(context.filename)?.layer !== 'domain') {
      return {}
    }

    const report = (node: ESTree.Node, name: string) => {
      context.report({ node, messageId: 'impure', data: { name } })
    }

    return {
      ImportDeclaration(node) {
        const source = node.source.value

        if (node.importKind === 'type') {
          return
        }

        if (effectfulModules.test(source)) {
          report(node, source)

          return
        }

        for (const specifier of node.specifiers) {
          if (
            source === 'effect' &&
            specifier.type === 'ImportSpecifier' &&
            specifier.importKind !== 'type' &&
            specifier.imported.type === 'Identifier' &&
            effectfulExports.has(specifier.imported.name)
          ) {
            report(specifier, specifier.imported.name)
          }
        }
      },
      MemberExpression(node) {
        const path = memberPath(node)

        if (path !== undefined && effectfulMembers.has(path)) {
          report(node, path)
        }
      },
    }
  },
})
