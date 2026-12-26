import { defineRule } from '@oxlint/plugins'

import { productionBackendSource, type BackendSource } from '../../backend-source.ts'
import { effectBindings } from './effect-bindings.ts'

const fork = /^fork/
const fiberModules = new Set(['FiberSet', 'FiberMap', 'FiberHandle'])
const fiberModulePath = /^effect\/(?:FiberSet|FiberMap|FiberHandle)$/

const mayFork = (source: BackendSource) =>
  source.layer === 'jobs' ||
  /^runtime\/(?!database\/)/.test(source.path) ||
  source.path === 'layers.ts'

export const noForksOutsideBoundariesRule = defineRule({
  meta: {
    type: 'problem',
    docs: { description: 'Only the shared runtime, jobs and the composition root start fibers.' },
    schema: [],
    messages: {
      fork: 'Run this work in the current fiber, or queue it. Fibers start only in runtime/ and jobs/.',
    },
  },
  create(context) {
    const source = productionBackendSource(context.filename)

    if (source === undefined || mayFork(source)) {
      return {}
    }

    const effect = effectBindings()

    return {
      ImportDeclaration(node) {
        if (node.importKind === 'type') {
          return
        }

        if (fiberModulePath.test(node.source.value)) {
          context.report({ node, messageId: 'fork' })

          return
        }

        for (const specifier of node.specifiers) {
          if (
            node.source.value === 'effect' &&
            specifier.type === 'ImportSpecifier' &&
            specifier.importKind !== 'type' &&
            specifier.imported.type === 'Identifier' &&
            fiberModules.has(specifier.imported.name)
          ) {
            context.report({ node: specifier, messageId: 'fork' })
          }
        }

        for (const imported of effect.collect(node)) {
          if (fork.test(imported.name)) {
            context.report({ node: imported.node, messageId: 'fork' })
          }
        }
      },
      MemberExpression(node) {
        const member = effect.member(node)

        if (member !== undefined && fork.test(member)) {
          context.report({ node, messageId: 'fork' })
        }
      },
    }
  },
})
