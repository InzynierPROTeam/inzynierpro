import { defineRule, type ESTree } from '@oxlint/plugins'
import { Predicate } from 'effect'

import { backendSource, backendUnitSource, productionUnitSource } from '../../backend-source.ts'
import { apiFileRole } from '../../source-role-policy.ts'
import { isTypeOnlyImport } from './imports.ts'
import { normalizedPath } from './path.ts'
import { importedNames, isCommand, reachedSources } from './write-dependencies.ts'

const transactionModule = /\/Transaction(?:\.[cm]?[jt]s)?$/
const transactionFile = /\/packages\/backend\/src\/runtime\/database\/Transaction\.ts$/
const toolkitFile = /\/mcp\/[A-Za-z0-9]+Toolkit\.ts$/
const coreLayers = new Set(['domain', 'ports', 'application'])

export const transactionBoundariesRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description: 'Keep transaction ownership in commands and use the shared Transaction service.',
    },
    schema: [],
    messages: {
      command:
        'Extract shared work into an application service. Commands cannot call other commands.',
      rawTransaction:
        'Use Transaction.run. The SQL transaction belongs in ~backend/runtime/database/Transaction.js.',
      transaction: 'Only commands can open transactions inside modules.',
    },
  },
  create(context) {
    const file = normalizedPath(context.filename)

    if (
      backendSource(file) === undefined ||
      transactionFile.test(file) ||
      /\.(test|spec)\.ts$/.test(file)
    ) {
      return {}
    }

    const { role } = apiFileRole(file)
    const command = role === 'command'
    const unitSource = backendUnitSource(file)
    const inModule = unitSource !== undefined && !unitSource.testing
    const core = coreLayers.has(productionUnitSource(file)?.layer ?? '')
    const callsNoCommand = inModule && (command || core || role === 'service' || role === 'queue')

    const checkCommand = (node: ESTree.Node, sources: ReturnType<typeof reachedSources>) => {
      if (callsNoCommand && sources.some(({ importer, source }) => isCommand(importer, source))) {
        context.report({ node, messageId: 'command' })
      }
    }

    return {
      ImportExpression(node) {
        if (node.source.type === 'Literal' && Predicate.isString(node.source.value)) {
          checkCommand(node, reachedSources(file, node.source.value))
        }
      },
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

        checkCommand(
          node,
          isTypeOnlyImport(node)
            ? [{ importer: file, source }]
            : reachedSources(file, source, importedNames(node.specifiers)),
        )

        if (
          inModule &&
          !command &&
          !toolkitFile.test(file) &&
          transactionModule.test(source) &&
          node.importKind !== 'type' &&
          node.specifiers.some(
            specifier =>
              specifier.type === 'ImportNamespaceSpecifier' ||
              (specifier.type === 'ImportSpecifier' &&
                specifier.importKind !== 'type' &&
                specifier.imported.type === 'Identifier' &&
                specifier.imported.name === 'Transaction'),
          )
        ) {
          context.report({ node, messageId: 'transaction' })
        }
      },
      ExportNamedDeclaration(node) {
        if (
          inModule &&
          node.source &&
          node.exportKind !== 'type' &&
          transactionModule.test(node.source.value) &&
          node.specifiers.some(
            specifier =>
              specifier.exportKind !== 'type' &&
              specifier.local.type === 'Identifier' &&
              specifier.local.name === 'Transaction',
          )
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
