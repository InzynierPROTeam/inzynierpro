import { posix } from 'node:path'

import { defineRule } from '@oxlint/plugins'

import {
  backendAlias,
  classifyBackendPath,
  importedBackendPath,
  importVisitor,
  rewrittenBackendSource,
  type BackendUnit,
} from '../../backend-source.ts'

const isOwned = (unit: BackendUnit) => unit.kind === 'module' || unit.kind === 'workflow'

const relativeSpecifier = (from: string, to: string) => {
  const path = posix.relative(posix.dirname(from), to)

  return path.startsWith('.') ? path : `./${path}`
}

export const backendImportPathsRule = defineRule({
  meta: {
    type: 'suggestion',
    fixable: 'code',
    docs: {
      description: 'Import inside a backend module relatively and across modules by the alias.',
    },
    schema: [],
    messages: {
      relative: 'Import a file of the same module by its relative path, {{expected}}.',
      alias: 'Cross a module boundary through the alias, {{expected}}.',
    },
  },
  create(context) {
    const source = rewrittenBackendSource(context.filename)

    if (source === undefined || source.root !== 'packages/backend') {
      return {}
    }

    return importVisitor((_, specifier, node) => {
      const path = importedBackendPath(context.filename, specifier)

      if (path === undefined) {
        return
      }

      const target = classifyBackendPath(path)

      if (!isOwned(source.unit) && !isOwned(target.unit)) {
        return
      }

      const inside = source.unit.kind === target.unit.kind && source.unit.name === target.unit.name

      const aliased = specifier.startsWith(backendAlias)

      if (inside !== aliased) {
        return
      }

      const written = specifier.endsWith('.js') ? path.replace(/\.ts$/, '.js') : path

      const expected = inside
        ? relativeSpecifier(source.path, written)
        : `${backendAlias}${written}`

      context.report({
        node,
        messageId: inside ? 'relative' : 'alias',
        data: { expected },
        fix: fixer => fixer.replaceText(node, `'${expected}'`),
      })
    })
  },
})
