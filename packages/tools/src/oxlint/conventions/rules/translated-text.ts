import { defineRule, type ESTree } from '@oxlint/plugins'
import { Predicate } from 'effect'

import { normalizedPath } from './path.ts'

const letter = /\p{L}/u

const textAttributes = new Set([
  'alt',
  'aria-description',
  'aria-label',
  'aria-placeholder',
  'aria-roledescription',
  'aria-valuetext',
  'closeLabel',
  'label',
  'placeholder',
  'title',
])

const hasHardCodedText = (expression: ESTree.Node): boolean => {
  if (expression.type === 'Literal') {
    return Predicate.isString(expression.value) && letter.test(expression.value)
  }

  if (expression.type === 'TemplateLiteral') {
    return expression.quasis.some(quasi => letter.test(quasi.value.raw))
  }

  if (expression.type === 'ConditionalExpression') {
    return hasHardCodedText(expression.consequent) || hasHardCodedText(expression.alternate)
  }

  return expression.type === 'LogicalExpression' && hasHardCodedText(expression.right)
}

export const translatedTextRule = defineRule({
  meta: {
    type: 'problem',
    docs: { description: 'Keep user-facing text of the admin application in its message files.' },
    schema: [],
    messages: {
      text: 'Add this text to `apps/admin/messages/{pl,en}.json` and render it with `m[...]()`.',
    },
  },
  create(context) {
    const path = normalizedPath(context.filename)

    if (!path.includes('/apps/admin/src/') || /\.(?:test|spec)\.tsx$/.test(path)) {
      return {}
    }

    return {
      JSXText(node) {
        if (letter.test(node.value)) {
          context.report({ node, messageId: 'text' })
        }
      },
      JSXExpressionContainer(node) {
        const { parent, expression } = node

        if (
          (parent.type === 'JSXElement' || parent.type === 'JSXFragment') &&
          expression.type !== 'JSXEmptyExpression' &&
          hasHardCodedText(expression)
        ) {
          context.report({ node: expression, messageId: 'text' })
        }
      },
      JSXAttribute(node) {
        const { name, value } = node

        if (name.type !== 'JSXIdentifier' || !textAttributes.has(name.name) || value === null) {
          return
        }

        const expression = value.type === 'JSXExpressionContainer' ? value.expression : value

        if (expression.type !== 'JSXEmptyExpression' && hasHardCodedText(expression)) {
          context.report({ node: value, messageId: 'text' })
        }
      },
    }
  },
})
