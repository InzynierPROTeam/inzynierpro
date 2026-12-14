import { defineRule, type ESTree } from '@oxlint/plugins'
import { Predicate } from 'effect'

import { memberPath } from './member-path.ts'
import { normalizedPath } from './path.ts'

const comparisonOperators = new Set(['===', '!==', '==', '!='])
const matchPatterns = new Set(['Match.when', 'Match.whenOr', 'Match.not'])

const isText = (node: ESTree.Node) =>
  node.type === 'Literal' && Predicate.isString(node.value) && node.value !== ''

export const noMagicStringsRule = defineRule({
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      magic:
        'Compare with a named constant from the module that owns this value instead of repeating the string literal.',
    },
  },
  create(context) {
    if (/\.(test|spec)\.[cm]?[jt]sx?$/.test(normalizedPath(context.filename))) {
      return {}
    }

    const report = (node: ESTree.Node) => {
      if (isText(node)) {
        context.report({ node, messageId: 'magic' })
      }
    }

    return {
      BinaryExpression(node) {
        const typeCheck = [node.left, node.right].some(
          side => side.type === 'UnaryExpression' && side.operator === 'typeof',
        )

        if (comparisonOperators.has(node.operator) && !typeCheck) {
          report(node.left)
          report(node.right)
        }
      },
      SwitchCase(node) {
        if (node.test) {
          report(node.test)
        }
      },
      CallExpression(node) {
        if (matchPatterns.has(memberPath(node.callee) ?? '')) {
          node.arguments.forEach(report)
        }
      },
    }
  },
})
