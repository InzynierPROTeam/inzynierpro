import { defineRule, type ESTree } from '@oxlint/plugins'

import { rewrittenBackendSource } from '../../backend-source.ts'
import { normalizedPath } from './path.ts'

const isWrittenOut = (argument: ESTree.Argument) =>
  argument.type === 'ObjectExpression' &&
  argument.properties.every(property => property.type !== 'SpreadElement')

export const writtenErrorMappingsRule = defineRule({
  meta: {
    type: 'suggestion',
    docs: { description: 'Write the error mappings of each endpoint out in its handler.' },
    schema: [],
    messages: {
      shared: "Write this endpoint's error mappings out in the object given to `catchTags`.",
    },
  },
  create(context) {
    const source = rewrittenBackendSource(normalizedPath(context.filename))

    if (source?.layer !== 'http' || !source.name.endsWith('Handlers')) {
      return {}
    }

    return {
      CallExpression(node) {
        const { callee } = node

        if (
          callee.type === 'MemberExpression' &&
          callee.property.type === 'Identifier' &&
          callee.property.name === 'catchTags' &&
          !node.arguments.some(isWrittenOut)
        ) {
          context.report({ node, messageId: 'shared' })
        }
      },
    }
  },
})
