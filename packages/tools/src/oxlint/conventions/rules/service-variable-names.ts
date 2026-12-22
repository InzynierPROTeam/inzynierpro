import { defineRule, type ESTree } from '@oxlint/plugins'

import { rewrittenBackendSource } from '../../backend-source.ts'
import { canRenameReferences, replaceReferences } from '../../rename-binding.ts'
import { normalizedPath } from './path.ts'

const suffixedService = /^[A-Z][A-Za-z0-9]*(?:Reader|Repository|Service)$/
const tagName = /^[A-Z][A-Za-z0-9]*[a-z][A-Za-z0-9]*$/
const leadingCapitals = /^[A-Z]+(?![a-z0-9])|^[A-Z]/

const conventionalNames = new Map([['SqlClient', 'sql']])

const variableName = (service: string) =>
  conventionalNames.get(service) ??
  service.replace(leadingCapitals, capitals => capitals.toLowerCase())

const tagOf = (expression: ESTree.Expression) => {
  if (expression.type === 'Identifier') {
    return expression.name
  }

  if (
    expression.type === 'MemberExpression' &&
    !expression.computed &&
    expression.object.type === 'Identifier' &&
    expression.property.type === 'Identifier'
  ) {
    return expression.property.name
  }

  return undefined
}

export const serviceVariableNamesRule = defineRule({
  meta: {
    type: 'suggestion',
    fixable: 'code',
    docs: { description: 'Name a retrieved Effect service after its concrete service.' },
    schema: [],
    messages: {
      name: 'Name the retrieved `{{service}}` `{{expected}}`, so use cases, adapters and fixtures share one name.',
    },
  },
  create(context) {
    const everyService = rewrittenBackendSource(context.filename) !== undefined

    if (!everyService && !normalizedPath(context.filename).includes('/apps/api/src/')) {
      return {}
    }

    const serviceOf = (expression: ESTree.Expression) => {
      if (!everyService) {
        const suffixed = expression.type === 'Identifier' && suffixedService.test(expression.name)

        return suffixed ? expression.name : undefined
      }

      const tag = tagOf(expression)

      return tag !== undefined && tagName.test(tag) ? tag : undefined
    }

    return {
      VariableDeclarator(node) {
        const { id, init } = node

        if (
          id.type !== 'Identifier' ||
          init?.type !== 'YieldExpression' ||
          !init.delegate ||
          init.argument === null
        ) {
          return
        }

        const service = serviceOf(init.argument)

        if (service === undefined) {
          return
        }

        const expected = variableName(service)

        if (id.name === expected) {
          return
        }

        const [variable] = context.sourceCode.getDeclaredVariables(node)

        const fixable =
          everyService &&
          variable !== undefined &&
          node.parent.parent?.type !== 'ExportNamedDeclaration' &&
          !context.sourceCode.getScope(node).set.has(expected) &&
          canRenameReferences(context, variable, expected)

        context.report({
          node: id,
          messageId: 'name',
          data: { service, expected },
          fix: fixer =>
            fixable
              ? [
                  fixer.replaceTextRange([id.range[0], id.range[0] + id.name.length], expected),
                  ...replaceReferences(fixer, variable, expected),
                ]
              : [],
        })
      },
    }
  },
})
