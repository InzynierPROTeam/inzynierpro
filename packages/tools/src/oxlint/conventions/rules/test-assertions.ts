import { defineRule, type ESTree } from '@oxlint/plugins'

import { rewrittenBackendSource } from '../../backend-source.ts'
import { completeTestCall } from '../../test-calls.ts'

const notATest = [
  'layer',
  'describe',
  'suite',
  'beforeAll',
  'beforeEach',
  'afterAll',
  'afterEach',
  'extend',
  'skip',
  'todo',
]

const assertionName = /^(?:expect|assert)/

const rootName = (expression: ESTree.Expression): string | undefined => {
  if (expression.type === 'Identifier') {
    return expression.name
  }

  if (expression.type === 'MemberExpression') {
    return rootName(expression.object)
  }

  return expression.type === 'CallExpression' ? rootName(expression.callee) : undefined
}

const hasBody = (argument: ESTree.Argument) =>
  argument.type === 'ArrowFunctionExpression' || argument.type === 'FunctionExpression'

export const testAssertionsRule = defineRule({
  meta: {
    type: 'problem',
    docs: { description: 'Every backend test asserts something.' },
    schema: [],
    messages: {
      assertion:
        'Assert the outcome with `expect` or `assert`; a test without an assertion only shows that nothing threw.',
    },
  },
  create(context) {
    if (rewrittenBackendSource(context.filename)?.test === undefined) {
      return {}
    }

    const imported = new Set<string>()
    const open: Array<{ readonly node: ESTree.CallExpression; asserted: boolean }> = []

    const isTest = (node: ESTree.CallExpression) => {
      const call = completeTestCall(node)

      return (
        call !== undefined &&
        call.runner !== 'describe' &&
        !call.members.some(member => notATest.includes(member)) &&
        node.arguments.some(hasBody)
      )
    }

    return {
      ImportDeclaration(node) {
        if (node.source.value === '@effect/vitest/utils') {
          for (const specifier of node.specifiers) {
            imported.add(specifier.local.name)
          }
        }
      },
      CallExpression(node) {
        if (isTest(node)) {
          open.push({ node, asserted: false })

          return
        }

        const name = rootName(node.callee) ?? ''

        if (assertionName.test(name) || imported.has(name)) {
          for (const test of open) {
            test.asserted = true
          }
        }
      },
      'CallExpression:exit'(node) {
        if (open.at(-1)?.node.range[0] !== node.range[0] || !isTest(node)) {
          return
        }

        if (open.pop()?.asserted === false) {
          context.report({ node: node.callee, messageId: 'assertion' })
        }
      },
    }
  },
})
