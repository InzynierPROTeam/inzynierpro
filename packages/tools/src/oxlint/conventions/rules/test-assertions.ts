import { defineRule, type ESTree } from '@oxlint/plugins'

import { rewrittenBackendSource } from '../../backend-source.ts'
import { completeTestCall } from '../../test-calls.ts'
import { assertingHelpers } from './asserting-helpers.ts'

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

const isConstant = (argument: ESTree.Argument) =>
  argument.type === 'Literal' ||
  (argument.type === 'Identifier' && argument.name === 'undefined') ||
  (argument.type === 'TemplateLiteral' && argument.expressions.length === 0)

const memberName = (node: ESTree.Expression) =>
  node.type === 'MemberExpression' && node.property.type === 'Identifier'
    ? node.property.name
    : undefined

const isBareSubject = ({ arguments: [first], parent }: ESTree.CallExpression) =>
  parent.type !== 'MemberExpression' || (first !== undefined && isConstant(first))

const isHollow = (node: ESTree.CallExpression) => {
  const { callee } = node
  const name = rootName(callee)
  const member = memberName(callee)

  if (name === 'assert') {
    return member !== 'fail' && node.arguments.length > 0 && node.arguments.every(isConstant)
  }

  if (name !== 'expect') {
    return false
  }

  if (callee.type === 'Identifier') {
    return isBareSubject(node)
  }

  const onExpect = callee.type === 'MemberExpression' && callee.object.type === 'Identifier'

  if (onExpect && (member === 'soft' || member === 'poll')) {
    return isBareSubject(node)
  }

  return !(onExpect && (member === 'fail' || member === 'unreachable'))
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
        'Assert an outcome: `expect(value).toX()` or `assert` on a computed value, directly or through a helper that does.',
    },
  },
  create(context) {
    if (rewrittenBackendSource(context.filename)?.test === undefined) {
      return {}
    }

    const imported = new Set<string>()
    const open: Array<{ readonly node: ESTree.CallExpression; asserted: boolean }> = []
    let helpers: ReadonlySet<string> = new Set()

    const asserted = () => {
      for (const test of open) {
        test.asserted = true
      }
    }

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
      Program() {
        helpers = assertingHelpers(context.filename, context.sourceCode.getText())
      },
      ImportDeclaration(node) {
        if (node.source.value === '@effect/vitest/utils') {
          for (const specifier of node.specifiers) {
            imported.add(specifier.local.name)
          }
        }
      },
      Identifier(node) {
        if (open.length > 0 && helpers.has(node.name)) {
          asserted()
        }
      },
      CallExpression(node) {
        if (isTest(node)) {
          open.push({ node, asserted: false })

          return
        }

        const name = rootName(node.callee) ?? ''

        if ((assertionName.test(name) || imported.has(name)) && !isHollow(node)) {
          asserted()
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
