import { defineRule, type ESTree } from '@oxlint/plugins'

import { productionBackendSource } from '../../backend-source.ts'
import { isSqlTag } from './sql-tag.ts'

const lockClause =
  /\bFOR\s+(?:NO\s+KEY\s+UPDATE|UPDATE|KEY\s+SHARE|SHARE)\b|\bpg_(?:try_)?advisory_/i

const lockName = /^lock(?:[A-Z]|$)/
const readerName = /^Sql[A-Za-z0-9]*Reader$/
const queryKey = 'execute'

const nameOf = (node: ESTree.Node) => {
  if (node.type === 'Property' || node.type === 'VariableDeclarator') {
    const key = node.type === 'Property' ? node.key : node.id

    return key.type === 'Identifier' ? key.name : undefined
  }

  return undefined
}

const statementName = (node: ESTree.Node) => {
  for (let current = node.parent; current; current = current.parent) {
    const name = nameOf(current)

    if (name !== undefined && name !== queryKey) {
      return name
    }
  }

  return undefined
}

export const lockingStatementsRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description: 'Name every locking statement lock… and keep locks out of readers.',
    },
    schema: [],
    messages: {
      name: 'This statement takes a lock, so its name must start with `lock`.',
      reader: 'A reader takes no lock. Lock in a repository, inside the command transaction.',
    },
  },
  create(context) {
    const source = productionBackendSource(context.filename)

    if (source === undefined || source.path.startsWith('database/migrations/')) {
      return {}
    }

    const reader = readerName.test(source.name)

    return {
      TaggedTemplateExpression(node) {
        const text = node.quasi.quasis.map(quasi => quasi.value.raw).join('?')

        if (!isSqlTag(node.tag) || !lockClause.test(text)) {
          return
        }

        if (reader) {
          context.report({ node, messageId: 'reader' })
        } else if (!lockName.test(statementName(node) ?? '')) {
          context.report({ node, messageId: 'name' })
        }
      },
      CallExpression(node) {
        if (
          reader &&
          node.callee.type === 'MemberExpression' &&
          node.callee.property.type === 'Identifier' &&
          lockName.test(node.callee.property.name)
        ) {
          context.report({ node, messageId: 'reader' })
        }
      },
    }
  },
})
