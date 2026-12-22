import { defineRule, type ESTree } from '@oxlint/plugins'

import { importVisitor, rewrittenBackendSource } from '../../backend-source.ts'

const timers = /^(?:node:)?timers(?:\/promises)?$/
const delays = ['sleep', 'setTimeout', 'setInterval']

const isDelay = (callee: ESTree.Expression) => {
  if (callee.type === 'Identifier') {
    return delays.includes(callee.name)
  }

  if (callee.type !== 'MemberExpression' || callee.computed) {
    return false
  }

  const method = callee.property.type === 'Identifier' ? callee.property.name : ''
  const effect = callee.object.type === 'Identifier' && callee.object.name === 'Effect'

  return delays.includes(method) || (effect && method === 'delay')
}

export const noTestDelaysRule = defineRule({
  meta: {
    type: 'problem',
    docs: { description: 'Backend tests wait for events, not for time.' },
    schema: [],
    messages: {
      delay:
        'Do not wait for a fixed time: synchronize on a Deferred, or move time with TestClock or the business clock.',
    },
  },
  create(context) {
    const source = rewrittenBackendSource(context.filename)

    if (source === undefined || (source.test === undefined && !source.testing)) {
      return {}
    }

    return {
      ...importVisitor((node, specifier) => {
        if (timers.test(specifier)) {
          context.report({ node, messageId: 'delay' })
        }
      }),
      CallExpression(node) {
        if (node.callee.type !== 'Super' && isDelay(node.callee)) {
          context.report({ node, messageId: 'delay' })
        }
      },
    }
  },
})
