import { defineRule } from '@oxlint/plugins'

import { productionBackendSource } from '../../backend-source.ts'
import { memberPath } from './member-path.ts'
import { constantTexts, isSqlTag, rawFragments } from './sql-tag.ts'

const transactionControl = /(?:^|;)\s*(?:BEGIN|COMMIT|ROLLBACK|SAVEPOINT|START\s+TRANSACTION)\b/i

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
