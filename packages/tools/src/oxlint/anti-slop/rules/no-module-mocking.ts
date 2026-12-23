import { defineRule } from '@oxlint/plugins'
import type { ESTree, SourceCode } from '@oxlint/plugins'
import { Predicate } from 'effect'

import { rewrittenBackendSource } from '../../backend-source.ts'
import { resolveVariable } from '../shared/scope.ts'

const moduleMockMethods = new Set(['doMock', 'mock', 'unstable_mockModule'])

const globalDoubleMethods = new Set([
  'setSystemTime',
  'spyOn',
  'stubEnv',
  'stubGlobal',
  'useFakeTimers',
])

function importedName(node: ESTree.Node): string | null {
  if (node.type !== 'ImportSpecifier') {
    return null
  }

  return node.imported.type === 'Identifier' ? node.imported.name : node.imported.value
}

function isTestFrameworkObject(
  sourceCode: SourceCode,
  expression: ESTree.Expression,
): expression is ESTree.IdentifierReference {
  if (expression.type !== 'Identifier') {
    return false
  }

  if (
    (expression.name === 'vi' || expression.name === 'jest') &&
    sourceCode.isGlobalReference(expression)
  ) {
    return true
  }

  const variable = resolveVariable(sourceCode, expression)

  if (variable === null || variable.defs.length === 0) {
    return expression.name === 'vi' || expression.name === 'jest'
  }

  return variable.defs.some(definition => {
    if (definition.type !== 'ImportBinding' || definition.parent?.type !== 'ImportDeclaration') {
      return false
    }

    const source = definition.parent.source.value
    const name = importedName(definition.node)

    return (source === 'vitest' && name === 'vi') || (source === '@jest/globals' && name === 'jest')
  })
}

function frameworkMethod(sourceCode: SourceCode, callee: ESTree.Expression): string | null {
  if (!('property' in callee) || !('object' in callee) || !('computed' in callee)) {
    return null
  }

  if (!isTestFrameworkObject(sourceCode, callee.object)) {
    return null
  }

  const property = callee.property

  if (callee.computed) {
    return property.type === 'Literal' && Predicate.isString(property.value) ? property.value : null
  }

  return property.type === 'Identifier' ? property.name : null
}

export const noModuleMockingRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow Vitest and Jest module mocking; tests must replace dependencies through real interfaces.',
    },
    messages: {
      moduleMock:
        'Replace module mocking with dependency injection through a real interface, service layer, or faithful test implementation.',
      globalDouble:
        'Do not spy on, stub or fake globals in backend tests. Supply a test implementation through a Layer; TestClock controls time.',
    },
  },
  createOnce(context) {
    return {
      CallExpression(node) {
        if (node.callee.type === 'Super' || node.callee.type === 'V8IntrinsicExpression') {
          return
        }

        const method = frameworkMethod(context.sourceCode, node.callee) ?? ''

        if (moduleMockMethods.has(method)) {
          context.report({ node, messageId: 'moduleMock' })
        } else if (
          globalDoubleMethods.has(method) &&
          rewrittenBackendSource(context.filename) !== undefined
        ) {
          context.report({ node, messageId: 'globalDouble' })
        }
      },
    }
  },
})
