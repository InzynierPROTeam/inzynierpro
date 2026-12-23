import { defineRule, type ESTree } from '@oxlint/plugins'

import { productionUnitSource, type BackendLayer } from '../../backend-source.ts'
import { memberPath } from './member-path.ts'

const repeating = new Set([
  'Effect.eventually',
  'Effect.forever',
  'Effect.repeat',
  'Effect.repeatOrElse',
  'Effect.retry',
  'Effect.retryOrElse',
  'Effect.schedule',
  'Effect.scheduleFrom',
  'Stream.forever',
  'Stream.repeat',
  'Stream.retry',
  'Stream.schedule',
])

const boundaries: ReadonlyArray<BackendLayer> = ['infrastructure', 'entry']
const conditions = new Set(['until', 'while'])
const repeats = 'Effect.repeat'

const repeatsUntilCondition = (node: ESTree.MemberExpression) =>
  memberPath(node) === repeats &&
  node.parent.type === 'CallExpression' &&
  node.parent.arguments.some(
    argument =>
      argument.type === 'ObjectExpression' &&
      argument.properties.some(
        property =>
          property.type === 'Property' &&
          property.key.type === 'Identifier' &&
          conditions.has(property.key.name),
      ),
  )

export const noRetriesOutsideBoundariesRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description:
        'Run an operation once; adapters, queues and the runtime decide about repeating.',
    },
    schema: [],
    messages: {
      repeat:
        'Run this once. A queue retries a job, and only an adapter in infrastructure/ retries the foreign call it makes.',
    },
  },
  create(context) {
    const layer = productionUnitSource(context.filename)?.layer

    if (layer === undefined || boundaries.includes(layer)) {
      return {}
    }

    const report = (node: ESTree.Node) => context.report({ node, messageId: 'repeat' })

    return {
      MemberExpression(node) {
        if (repeating.has(memberPath(node) ?? '') && !repeatsUntilCondition(node)) {
          report(node)
        }
      },
      ImportSpecifier(node) {
        const { parent, imported } = node

        if (parent.type !== 'ImportDeclaration' || imported.type !== 'Identifier') {
          return
        }

        const module = /^effect\/(Effect|Stream)$/.exec(parent.source.value)?.[1]

        if (module !== undefined && repeating.has(`${module}.${imported.name}`)) {
          report(node)
        }
      },
    }
  },
})
