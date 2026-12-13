import { defineRule, type ESTree } from '@oxlint/plugins'

const justification = /^TESTID:\s*\S/
const testIdQuery = /^(?:get|query|find)(?:All)?ByTestId$/

export const justifiedTestIdsRule = defineRule({
  meta: {
    type: 'problem',
    docs: { description: 'Select by role and accessible name; justify every test id.' },
    schema: [],
    messages: {
      testId:
        'Select by role and accessible name. A test id needs a `TESTID:` comment on the line above explaining why none fits.',
    },
  },
  create(context) {
    const requireJustification = (node: ESTree.Node) => {
      const justified = context.sourceCode.getAllComments().some(comment => {
        const distance = node.loc.start.line - comment.loc.end.line

        return justification.test(comment.value.trim()) && distance >= 0 && distance <= 1
      })

      if (!justified) {
        context.report({ node, messageId: 'testId' })
      }
    }

    return {
      JSXAttribute(node) {
        if (node.name.type === 'JSXIdentifier' && node.name.name === 'data-testid') {
          requireJustification(node)
        }
      },
      CallExpression(node) {
        if (
          node.callee.type === 'MemberExpression' &&
          node.callee.property.type === 'Identifier' &&
          testIdQuery.test(node.callee.property.name)
        ) {
          requireJustification(node)
        }
      },
    }
  },
})
