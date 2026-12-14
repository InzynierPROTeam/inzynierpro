import { defineRule } from '@oxlint/plugins'

import { apiFileRole } from '../../source-role-policy.ts'
import { normalizedPath } from './path.ts'

export const transactionBoundariesRule = defineRule({
  meta: {
    type: 'problem',
    docs: { description: 'Keep transaction ownership in commands and their transaction scopes.' },
    schema: [],
    messages: {
      command:
        'Extract shared work into an application service. Commands cannot call other commands.',
      transaction: 'Only commands and their transaction scopes can open transactions.',
    },
  },
  create(context) {
    const file = normalizedPath(context.filename)

    if (!file.includes('/apps/api/src/modules/') || /\.(test|spec)\.ts$/.test(file)) {
      return {}
    }

    const { role } = apiFileRole(file)
    const command = role === 'command'

    return {
      ImportDeclaration(node) {
        const source = node.source.value
        const target = apiFileRole(source).role

        if (
          target === 'command' &&
          (command || role === 'service' || role === 'transaction' || role === 'queue')
        ) {
          context.report({ node, messageId: 'command' })
        }

        if (
          !command &&
          (target === 'transaction' ||
            (role !== 'transaction' &&
              source.endsWith('/transaction.js') &&
              node.importKind !== 'type' &&
              node.specifiers.some(
                s =>
                  s.type === 'ImportNamespaceSpecifier' ||
                  (s.type === 'ImportSpecifier' &&
                    s.importKind !== 'type' &&
                    s.imported.type === 'Identifier' &&
                    s.imported.name === 'Transaction'),
              )))
        ) {
          context.report({ node, messageId: 'transaction' })
        }
      },
      ExportNamedDeclaration(node) {
        if (!command || node.declaration?.type !== 'VariableDeclaration') {
          return
        }

        for (const declaration of node.declaration.declarations) {
          for (const variable of context.sourceCode.getDeclaredVariables(declaration)) {
            for (const reference of variable.references) {
              if (reference.isRead() && reference.identifier.parent.type !== 'TSTypeQuery') {
                context.report({ node: reference.identifier, messageId: 'command' })
              }
            }
          }
        }
      },
    }
  },
})
