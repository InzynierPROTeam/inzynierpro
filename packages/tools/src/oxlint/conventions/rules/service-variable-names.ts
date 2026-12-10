import { defineRule } from '@oxlint/plugins'

import { normalizedPath } from './path.ts'

const serviceName = /^[A-Z][A-Za-z0-9]*(?:Reader|Repository|Service)$/

const variableName = (service: string) => service.charAt(0).toLowerCase() + service.slice(1)

export const serviceVariableNamesRule = defineRule({
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Name a retrieved Effect reader, repository or service after its concrete service.',
    },
    schema: [],
    messages: {
      name: 'Name the retrieved `{{service}}` `{{expected}}`, so use cases, adapters and fixtures share one name.',
    },
  },
  create(context) {
    if (!normalizedPath(context.filename).includes('/apps/api/src/')) {
      return {}
    }

    return {
      VariableDeclarator(node) {
        const { id, init } = node

        if (
          id.type !== 'Identifier' ||
          init?.type !== 'YieldExpression' ||
          !init.delegate ||
          init.argument?.type !== 'Identifier' ||
          !serviceName.test(init.argument.name)
        ) {
          return
        }

        const expected = variableName(init.argument.name)

        if (id.name !== expected) {
          context.report({
            node: id,
            messageId: 'name',
            data: { service: init.argument.name, expected },
          })
        }
      },
    }
  },
})
