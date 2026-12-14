import { defineRule, type ESTree } from '@oxlint/plugins'
import { Predicate } from 'effect'
import { parseSync } from 'oxc-parser'

import { apiFileRole } from '../../source-role-policy.ts'
import { normalizedPath } from './path.ts'
import { storageWrite, writeDependency, writes } from './write-dependencies.ts'

export const queriesReadOnlyRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description:
        'Keep queries, policies and projections free of direct and transitive write dependencies.',
    },
    schema: [],
    messages: {
      write: 'Use a reader. Queries, policies and projections cannot depend on writes.',
      indirect:
        'This dependency grants write access through {{chain}}. Extract the read operation.',
    },
  },
  create(context) {
    const file = normalizedPath(context.filename)
    const { role } = apiFileRole(file)

    if (
      !file.includes('/apps/api/src/modules/') ||
      (role !== 'query' && role !== 'policy' && role !== 'projection')
    ) {
      return {}
    }

    const check = (node: ESTree.Node, source: string, typeOnly = false) => {
      if (writes(source)) {
        context.report({ node, messageId: 'write' })

        return
      }

      if (!typeOnly && apiFileRole(source).role !== 'transaction') {
        const chain = writeDependency(file, source)

        if (chain) {
          context.report({ node, messageId: 'indirect', data: { chain: chain.join(' -> ') } })
        }
      }
    }

    return {
      ImportDeclaration(node) {
        if (
          node.source.value.endsWith('/file-storage.port.js') &&
          storageWrite(parseSync(file, context.sourceCode.getText()).program)
        ) {
          context.report({ node, messageId: 'write' })

          return
        }

        check(
          node,
          node.source.value,
          node.importKind === 'type' ||
            (node.specifiers.length > 0 &&
              node.specifiers.every(s => s.type === 'ImportSpecifier' && s.importKind === 'type')),
        )
      },
      ImportExpression(node) {
        if (node.source.type === 'Literal' && Predicate.isString(node.source.value)) {
          check(node, node.source.value)
        }
      },
      CallExpression(node) {
        if (
          node.callee.type === 'Identifier' &&
          node.callee.name === 'require' &&
          node.arguments[0]?.type === 'Literal' &&
          Predicate.isString(node.arguments[0].value)
        ) {
          check(node, node.arguments[0].value)
        }
      },
    }
  },
})
