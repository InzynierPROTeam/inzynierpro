import { defineRule } from '@oxlint/plugins'

import { backendSource } from '../../backend-source.ts'
import { completeTestCall, enabledOptions } from '../../test-calls.ts'

export const noFocusedTestsRule = defineRule({
  meta: {
    type: 'problem',
    docs: { description: 'Never commit a focused backend test.' },
    schema: [],
    messages: { focused: 'Remove `only`: it silently skips every other test of the file.' },
  },
  create(context) {
    if (backendSource(context.filename)?.test === undefined) {
      return {}
    }

    return {
      CallExpression(node) {
        const call = completeTestCall(node)

        if (call !== undefined && [...call.members, ...enabledOptions(node)].includes('only')) {
          context.report({ node, messageId: 'focused' })
        }
      },
    }
  },
})
