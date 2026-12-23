import { defineRule, type ESTree } from '@oxlint/plugins'
import { Predicate } from 'effect'

import { productionBackendSource } from '../../backend-source.ts'
import { memberPath } from './member-path.ts'
import { isSqlTag } from './sql-tag.ts'

const transactionControl = /(?:^|;)\s*(?:BEGIN|COMMIT|ROLLBACK|SAVEPOINT|START\s+TRANSACTION)\b/i
const rawFragments = new Set(['sql.literal', 'sql.unsafe'])

const constantTexts = (node: ESTree.Node): ReadonlyArray<string> | undefined => {
  if (node.type === 'Literal') {
    return Predicate.isString(node.value) ? [node.value] : undefined
  }

  if (node.type === 'ConditionalExpression') {
    const consequent = constantTexts(node.consequent)
    const alternate = constantTexts(node.alternate)

    return consequent && alternate ? [...consequent, ...alternate] : undefined
  }

  return node.type === 'TemplateLiteral' && node.expressions.length === 0
    ? node.quasis.map(quasi => quasi.value.raw)
    : undefined
}

export const sqlTextRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description:
        'Leave transactions to the Transaction service and pass raw SQL only as written-out constants.',
    },
    schema: [],
    messages: {
      transaction: 'Use Transaction.run instead of transaction control statements.',
      raw: '{{name}} skips parameter binding, so it takes only constants written in place. Interpolate values as parameters.',
    },
  },
  create(context) {
    const source = productionBackendSource(context.filename)

    if (source === undefined || source.path.startsWith('database/migrations/')) {
      return {}
    }

    return {
      TaggedTemplateExpression(node) {
        const text = node.quasi.quasis.map(quasi => quasi.value.raw).join('?')

        if (isSqlTag(node.tag) && transactionControl.test(text)) {
          context.report({ node, messageId: 'transaction' })
        }
      },
      CallExpression(node) {
        const name = memberPath(node.callee)
        const [argument] = node.arguments

        if (name === undefined || !rawFragments.has(name) || argument === undefined) {
          return
        }

        const texts = constantTexts(argument)

        if (texts === undefined) {
          context.report({ node, messageId: 'raw', data: { name } })
        } else if (texts.some(text => transactionControl.test(text))) {
          context.report({ node, messageId: 'transaction' })
        }
      },
    }
  },
})
