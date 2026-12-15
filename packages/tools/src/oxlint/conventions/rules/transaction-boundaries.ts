import { defineRule } from '@oxlint/plugins'

import { apiFileRole } from '../../source-role-policy.ts'
import { normalizedPath } from './path.ts'

const transactionModule = /\/transaction(?:\.[cm]?[jt]s)?$/

export const transactionBoundariesRule = defineRule({
  meta: {
    type: 'problem',
    docs: { description: 'Keep transaction ownership in commands and their transaction scopes.' },
    schema: [],
    messages: {
      command:
        'Extract shared work into an application service. Commands cannot call other commands.',
      rawTransaction:
        'Use Transaction.run in a command or shared transaction scope. The SQL transaction belongs in ~api/lib/transaction.js.',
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
      MemberExpression(node) {
        const property = node.property

        if (
          (!node.computed &&
            property.type === 'Identifier' &&
            property.name === 'withTransaction') ||
          (node.computed && property.type === 'Literal' && property.value === 'withTransaction')
        ) {
          context.report({ node, messageId: 'rawTransaction' })
        }
      },
      Property(node) {
        if (
          node.parent.type === 'ObjectPattern' &&
          node.key.type === 'Identifier' &&
          !node.computed &&
          node.key.name === 'withTransaction'
        ) {
          context.report({ node, messageId: 'rawTransaction' })
        }
      },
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
              transactionModule.test(source) &&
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
        if (
          node.source &&
          node.exportKind !== 'type' &&
          (apiFileRole(node.source.value).role === 'transaction' ||
            (transactionModule.test(node.source.value) &&
              node.specifiers.some(
                specifier =>
                  specifier.exportKind !== 'type' &&
                  specifier.local.type === 'Identifier' &&
                  specifier.local.name === 'Transaction',
              )))
        ) {
          context.report({ node, messageId: 'transaction' })
        }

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
