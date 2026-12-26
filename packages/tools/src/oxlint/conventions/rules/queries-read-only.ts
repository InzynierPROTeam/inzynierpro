import { defineRule, type ESTree } from '@oxlint/plugins'
import { Predicate } from 'effect'
import { parseSync } from 'oxc-parser'

import {
  backendUnitSource,
  productionBackendSource,
  sqlRuntimeSource,
  staticSpecifier,
} from '../../backend-source.ts'
import { apiFileRole } from '../../source-role-policy.ts'
import { isTypeOnlyImport } from './imports.ts'
import { normalizedPath } from './path.ts'
import { sqlWriteChain } from './sql-writes.ts'
import {
  importedNames,
  runtimeWrite,
  storageWrite,
  writeDependency,
  writes,
} from './write-dependencies.ts'

export const queriesReadOnlyRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description:
        'Keep readers, queries, policies and projections free of direct and transitive write dependencies.',
    },
    schema: [],
    messages: {
      write: 'Use a reader. Queries, policies and projections cannot depend on writes.',
      indirect:
        'This dependency grants write access through {{chain}}. Extract the read operation.',
      reader:
        'A reader only reads, and it reaches SQL that writes through {{chain}}. Import statements files that contain no write.',
    },
  },
  create(context) {
    const file = normalizedPath(context.filename)
    const { role, adapter } = apiFileRole(file)
    const inUnit = backendUnitSource(file) !== undefined
    const runtimeReader = sqlRuntimeSource(file)?.name.endsWith('Reader') === true

    if (runtimeReader || (inUnit && role === 'reader' && adapter)) {
      const isBackendSource = productionBackendSource(file) !== undefined

      return {
        Program(node) {
          const chain = isBackendSource
            ? sqlWriteChain(file, context.sourceCode.getText())
            : undefined

          if (chain) {
            const data = { chain: chain.join(' -> ') || 'its own SQL' }

            context.report({ node, messageId: 'reader', data })
          }
        },
        ImportDeclaration(node) {
          if (!isTypeOnlyImport(node) && writes(file, node.source.value)) {
            context.report({ node, messageId: 'write' })
          }
        },
      }
    }

    const sharedMapper = productionBackendSource(file)?.layer === 'shared-mapper'
    const reading = role === 'query' || role === 'policy' || role === 'projection' || sharedMapper

    if (!inUnit || !reading) {
      return {}
    }

    const check = (
      node: ESTree.Node,
      source: string,
      typeOnly = false,
      names?: ReadonlyArray<string>,
    ) => {
      if (writes(file, source) || (!typeOnly && runtimeWrite(file, source))) {
        context.report({ node, messageId: 'write' })

        return
      }

      if (!typeOnly) {
        const chain = writeDependency(file, source, names)

        if (chain) {
          context.report({ node, messageId: 'indirect', data: { chain: chain.join(' -> ') } })
        }
      }
    }

    return {
      ImportDeclaration(node) {
        if (
          /\/(?:FileStorage|StoredFiles)\.js$/.test(node.source.value) &&
          storageWrite(parseSync(file, context.sourceCode.getText()).program)
        ) {
          context.report({ node, messageId: 'write' })

          return
        }

        check(node, node.source.value, isTypeOnlyImport(node), importedNames(node.specifiers))
      },
      ImportExpression(node) {
        const specifier = staticSpecifier(node.source)

        if (specifier !== undefined) {
          check(node, specifier)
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
