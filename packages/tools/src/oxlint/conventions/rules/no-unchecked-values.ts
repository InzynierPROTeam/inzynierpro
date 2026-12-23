import { defineRule } from '@oxlint/plugins'

import { productionBackendSource } from '../../backend-source.ts'

const throwingModules = new Set(['Option', 'Result'])
const throwing = /^getOrThrow/
const skippedChecks = new Set(['disableChecks', 'disableValidation'])

export const noUncheckedValuesRule = defineRule({
  meta: {
    type: 'problem',
    docs: { description: 'Neither presence nor validity is assumed: handle and check values.' },
    schema: [],
    messages: {
      unchecked:
        'Handle the absent value: fail with a typed error, or choose what to do with Option.match.',
      invalid: 'Keep the schema checks: {{name}} can construct a model that the schema refuses.',
    },
  },
  create(context) {
    if (productionBackendSource(context.filename) === undefined) {
      return {}
    }

    return {
      Property(node) {
        if (
          node.key.type === 'Identifier' &&
          skippedChecks.has(node.key.name) &&
          node.value.type === 'Literal' &&
          node.value.value === true
        ) {
          context.report({ node, messageId: 'invalid', data: { name: node.key.name } })
        }
      },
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
