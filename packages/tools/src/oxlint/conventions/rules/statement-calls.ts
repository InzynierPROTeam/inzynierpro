import { existsSync } from 'node:fs'

import type { Context, ESTree, Visitor } from '@oxlint/plugins'

import { importedFile } from './imported-file.ts'
import { writes } from './write-dependencies.ts'
import { writingNames } from './writing-statements.ts'

const statementsModule = /Statements\.js$/

export const statementCalls = (context: Context, filename: string): Visitor => {
  const factories = new Map<string, ReadonlySet<string>>()
  const bindings = new Map<string, ReadonlySet<string>>()

  const report = (node: ESTree.Node, name: string) => {
    context.report({ node, messageId: 'reader', data: { name } })
  }

  const writingOf = (node: ESTree.Node | null | undefined): ReadonlySet<string> | undefined => {
    if (node?.type === 'YieldExpression') {
      return writingOf(node.argument)
    }

    if (node?.type === 'CallExpression') {
      return writingOf(node.callee)
    }

    return node?.type === 'Identifier'
      ? (bindings.get(node.name) ?? factories.get(node.name))
      : undefined
  }

  return {
    ImportDeclaration(node) {
      const source = node.source.value

      if (node.importKind === 'type') {
        return
      }

      if (writes(source)) {
        context.report({ node, messageId: 'write' })

        return
      }

      const file = statementsModule.test(source) ? importedFile(filename, source) : ''

      if (!existsSync(file)) {
        return
      }

      const writing = writingNames(file)

      for (const specifier of node.specifiers) {
        if (specifier.type !== 'ImportSpecifier' || specifier.importKind === 'type') {
          continue
        }

        const name =
          specifier.imported.type === 'Identifier'
            ? specifier.imported.name
            : specifier.imported.value

        if (writing.has(name)) {
          report(specifier, name)
        }

        factories.set(specifier.local.name, writing)
      }
    },
    VariableDeclarator(node) {
      const writing = writingOf(node.init)

      if (writing === undefined) {
        return
      }

      if (node.id.type === 'Identifier') {
        bindings.set(node.id.name, writing)
      }

      if (node.id.type === 'ObjectPattern') {
        for (const property of node.id.properties) {
          if (
            property.type === 'Property' &&
            property.key.type === 'Identifier' &&
            writing.has(property.key.name)
          ) {
            report(property, property.key.name)
          }
        }
      }
    },
    MemberExpression(node) {
      const { object, property } = node
      const writing = writingOf(object)

      if (property.type === 'Identifier' && writing?.has(property.name)) {
        report(node, property.name)
      }
    },
  }
}
