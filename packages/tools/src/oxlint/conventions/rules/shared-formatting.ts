import { defineRule } from '@oxlint/plugins'

import { isFrontendSource, normalizedPath } from './path.ts'

const localeMethods = new Set(['toLocaleString', 'toLocaleDateString', 'toLocaleTimeString'])

export const sharedFormattingRule = defineRule({
  meta: {
    type: 'problem',
    docs: { description: 'Keep locale-aware formatting in @inzpro/utils.' },
    schema: [],
    messages: {
      shared: 'Format numbers, dates and plurals through @inzpro/utils (number, date, plural).',
    },
  },
  create(context) {
    if (
      !isFrontendSource(context.filename) ||
      /\.(?:test|spec)\.[cm]?[jt]sx?$/.test(normalizedPath(context.filename))
    ) {
      return {}
    }

    return {
      MemberExpression(node) {
        const intl = node.object.type === 'Identifier' && node.object.name === 'Intl'

        const locale =
          node.property.type === 'Identifier' &&
          localeMethods.has(node.property.name) &&
          node.parent?.type === 'CallExpression' &&
          node.parent.callee === node

        if (intl || locale) {
          context.report({ node, messageId: 'shared' })
        }
      },
    }
  },
})
