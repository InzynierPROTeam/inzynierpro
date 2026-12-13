import { defineRule, type ESTree } from '@oxlint/plugins'

const isProperty = (property: ESTree.ObjectExpression['properties'][number], name: string) =>
  property.type === 'Property' && property.key.type === 'Identifier' && property.key.name === name

const revalidates = (property: ESTree.ObjectExpression['properties'][number]) =>
  property.type === 'Property' &&
  isProperty(property, 'validationLogic') &&
  property.value.type === 'CallExpression' &&
  property.value.callee.type === 'Identifier' &&
  property.value.callee.name === 'revalidateLogic'

export const formRevalidateLogicRule = defineRule({
  meta: {
    type: 'problem',
    docs: { description: 'Validated TanStack forms share one revalidation behaviour.' },
    schema: [],
    messages: {
      logic: 'Add `validationLogic: revalidateLogic()` to a `useForm` call that has validators.',
    },
  },
  create(context) {
    return {
      CallExpression(node) {
        if (node.callee.type !== 'Identifier' || node.callee.name !== 'useForm') {
          return
        }

        const [options] = node.arguments

        if (
          options?.type === 'ObjectExpression' &&
          options.properties.some(property => isProperty(property, 'validators')) &&
          !options.properties.some(revalidates)
        ) {
          context.report({ node, messageId: 'logic' })
        }
      },
    }
  },
})
