import { defineRule, type ESTree } from '@oxlint/plugins'

import { memberPath } from './member-path.ts'
import { isModuleSource } from './path.ts'

const factories = new Set(['OffsetPaginatedResponse', 'CursorPaginatedResponse'])

const isNested = (node: ESTree.Node) => {
  const parent = node.parent

  if (parent?.type === 'CallExpression') {
    const name = memberPath(parent.callee)

    return name !== undefined && (name.startsWith('Schema.') || factories.has(name))
  }

  if (parent?.type !== 'Property') {
    return false
  }

  if (parent.key.type !== 'Identifier' || parent.key.name !== 'success') {
    return true
  }

  const container = parent.parent.parent

  return container?.type === 'CallExpression' && memberPath(container.callee) === 'Schema.Struct'
}

export const paginatedResponseRule = defineRule({
  meta: {
    type: 'problem',
    docs: { description: 'Return a single page at the response root.' },
    schema: [],
    messages: {
      nested: 'Return the page directly as { data, meta }. Fetch other collections separately.',
    },
  },
  create(context) {
    if (!isModuleSource(context.filename, 'api-contracts')) {
      return {}
    }

    const pages = new Set(factories)

    return {
      ImportDeclaration(node) {
        if (node.source.value !== '~api-contracts/utils/pagination.js') {
          return
        }

        for (const specifier of node.specifiers) {
          if (
            specifier.type === 'ImportSpecifier' &&
            specifier.imported.type === 'Identifier' &&
            factories.has(specifier.imported.name)
          ) {
            pages.add(specifier.local.name)
          }
        }
      },
      CallExpression(node) {
        if (node.callee.type !== 'Identifier' || !pages.has(node.callee.name)) {
          return
        }

        if (isNested(node)) {
          context.report({ node, messageId: 'nested' })
        }

        if (node.parent.type === 'VariableDeclarator') {
          const [variable] = context.sourceCode.getDeclaredVariables(node.parent)

          for (const ref of variable?.references ?? []) {
            if (ref.isRead() && isNested(ref.identifier)) {
              context.report({ node: ref.identifier, messageId: 'nested' })
            }
          }
        }
      },
    }
  },
})
