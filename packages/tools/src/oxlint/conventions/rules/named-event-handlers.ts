import { defineRule, type ESTree } from '@oxlint/plugins'

import { normalizedPath } from './path.ts'

const eventProp = /^on[A-Z]/

const isSingleCall = (body: ESTree.BlockStatement) => {
  const [statement, ...rest] = body.body

  return (
    rest.length === 0 &&
    statement?.type === 'ExpressionStatement' &&
    (statement.expression.type === 'CallExpression' ||
      (statement.expression.type === 'UnaryExpression' &&
        statement.expression.argument.type === 'CallExpression') ||
      (statement.expression.type === 'AwaitExpression' &&
        statement.expression.argument.type === 'CallExpression'))
  )
}

export const namedEventHandlersRule = defineRule({
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Move an event handler longer than a single call into a named const.',
    },
    schema: [],
    messages: {
      inline:
        'Move this `{{prop}}` handler into a named `const` in the component body (`const startSession = () => ...`) and pass it by name; only a single-call arrow may stay inline.',
    },
  },
  create(context) {
    if (!normalizedPath(context.filename).includes('/apps/platform/src/')) {
      return {}
    }

    return {
      JSXAttribute(node) {
        const { name, value } = node

        if (
          name.type !== 'JSXIdentifier' ||
          !eventProp.test(name.name) ||
          value?.type !== 'JSXExpressionContainer'
        ) {
          return
        }

        const handler = value.expression

        if (
          (handler.type === 'ArrowFunctionExpression' || handler.type === 'FunctionExpression') &&
          handler.body?.type === 'BlockStatement' &&
          !isSingleCall(handler.body)
        ) {
          context.report({ node: handler, messageId: 'inline', data: { prop: name.name } })
        }
      },
    }
  },
})
