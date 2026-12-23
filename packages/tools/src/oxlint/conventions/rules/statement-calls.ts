import type { Context, ESTree, Visitor } from '@oxlint/plugins'

import { importedFile } from './imported-file.ts'
import { memberPath } from './member-path.ts'
import { writes } from './write-dependencies.ts'
import {
  type Entity,
  namespaceOf,
  statementExports,
  statementsModule,
  writesTo,
} from './writing-statements.ts'

const keyName = (node: ESTree.Node, computed: boolean) => {
  if (node.type === 'Literal') {
    return String(node.value)
  }

  return node.type === 'Identifier' && !computed ? node.name : undefined
}

export const statementCalls = (context: Context, filename: string): Visitor => {
  const bindings = new Map<string, Entity>()

  const report = (node: ESTree.Node, name: string) => {
    context.report({ node, messageId: 'reader', data: { name } })
  }

  const entityOf = (node: ESTree.Node | null | undefined): Entity | undefined => {
    switch (node?.type) {
      case 'Identifier':
        return bindings.get(node.name)
      case 'YieldExpression':
        return entityOf(node.argument)
      case 'CallExpression':
        return entityOf(memberPath(node.callee) === 'Effect.map' ? node.arguments[1] : node.callee)
      case 'MemberExpression': {
        const name = keyName(node.property, node.computed)

        return name === undefined ? undefined : entityOf(node.object)?.member?.(name)
      }

      default:
        return undefined
    }
  }

  return {
    ImportDeclaration(node) {
      const source = node.source.value

      if (node.importKind === 'type') {
        return
      }

      if (writes(filename, source)) {
        context.report({ node, messageId: 'write' })

        return
      }

      if (!statementsModule.test(source)) {
        return
      }

      const exports = statementExports(importedFile(filename, source))

      for (const specifier of node.specifiers) {
        if (specifier.type === 'ImportNamespaceSpecifier') {
          bindings.set(specifier.local.name, namespaceOf(exports))
        }

        if (specifier.type !== 'ImportSpecifier' || specifier.importKind === 'type') {
          continue
        }

        const name =
          specifier.imported.type === 'Identifier'
            ? specifier.imported.name
            : specifier.imported.value

        const entity = exports.get(name)?.()

        if (entity === undefined) {
          continue
        }

        if (writesTo(entity)) {
          report(specifier, name)
        }

        bindings.set(specifier.local.name, entity)
      }
    },
    VariableDeclarator(node) {
      const entity = entityOf(node.init)

      if (entity === undefined) {
        return
      }

      if (node.id.type === 'Identifier') {
        bindings.set(node.id.name, entity)
      }

      if (node.id.type !== 'ObjectPattern') {
        return
      }

      for (const property of node.id.properties) {
        if (property.type !== 'Property') {
          continue
        }

        const name = keyName(property.key, property.computed)
        const member = name === undefined ? undefined : entity.member?.(name)

        if (name === undefined || member === undefined) {
          continue
        }

        if (writesTo(member)) {
          report(property, name)
        }

        if (property.value.type === 'Identifier') {
          bindings.set(property.value.name, member)
        }
      }
    },
    MemberExpression(node) {
      const name = keyName(node.property, node.computed)
      const member = name === undefined ? undefined : entityOf(node.object)?.member?.(name)

      if (name !== undefined && member !== undefined && writesTo(member)) {
        report(node, name)
      }
    },
  }
}
