import { defineRule, type ESTree, type Scope } from '@oxlint/plugins'

import { backendSource } from './backend-source.ts'

const packageEntry = /^(?:http|worker|database|telemetry)\.ts$/

const isPublicSurface = (filename: string) => {
  const source = backendSource(filename)

  if (source?.root !== 'packages/backend') {
    return false
  }

  return packageEntry.test(source.path) || (source.layer === 'entry' && source.name === 'public')
}

export const noReexports = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description: 'Require consumers to import directly from the module that owns an export.',
    },
    schema: [],
    messages: {
      reexport: 'Import directly from the owning module instead of re-exporting its bindings.',
    },
  },
  create(context) {
    const publicSurface = isPublicSurface(context.filename)

    const isImportedBinding = (local: Extract<ESTree.Node, { type: 'Identifier' }>): boolean => {
      let scope: Scope | null = context.sourceCode.getScope(local)

      while (scope !== null) {
        const variable = scope.set.get(local.name)

        if (variable !== undefined) {
          return variable.defs.some(definition => definition.type === 'ImportBinding')
        }

        scope = scope.upper
      }

      return false
    }

    return {
      ExportAllDeclaration(node) {
        context.report({ node, messageId: 'reexport' })
      },
      ExportDefaultDeclaration(node) {
        if (node.declaration.type === 'Identifier' && isImportedBinding(node.declaration)) {
          context.report({ node, messageId: 'reexport' })
        }
      },
      ExportNamedDeclaration(node) {
        const forwarded =
          node.source !== null ||
          node.specifiers.some(
            specifier =>
              specifier.local.type === 'Identifier' && isImportedBinding(specifier.local),
          )

        if (forwarded && !publicSurface) {
          context.report({ node, messageId: 'reexport' })
        }
      },
    }
  },
})
