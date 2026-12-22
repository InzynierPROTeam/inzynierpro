import { defineRule } from '@oxlint/plugins'

import { productionBackendSource } from '../../backend-source.ts'

const throwingModules = new Set(['Option', 'Result'])
const throwing = /^getOrThrow/

export const noUncheckedValuesRule = defineRule({
  meta: {
    type: 'problem',
    docs: { description: 'An absent value is handled, not assumed to be present.' },
    schema: [],
    messages: {
      unchecked:
        'Handle the absent value: fail with a typed error, or choose what to do with Option.match.',
    },
  },
  create(context) {
    if (productionBackendSource(context.filename) === undefined) {
      return {}
    }

    return {
      TSNonNullExpression(node) {
        context.report({ node, messageId: 'unchecked' })
      },
      MemberExpression(node) {
        if (
          node.object.type === 'Identifier' &&
          throwingModules.has(node.object.name) &&
          node.property.type === 'Identifier' &&
          throwing.test(node.property.name)
        ) {
          context.report({ node, messageId: 'unchecked' })
        }
      },
    }
  },
})
