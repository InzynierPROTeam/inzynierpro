import { defineRule } from '@oxlint/plugins'

import { productionBackendSource, type BackendSource } from '../../backend-source.ts'

const fork = /^fork/

const mayFork = (source: BackendSource) =>
  source.layer === 'jobs' || source.path.startsWith('runtime/') || source.path === 'layers.ts'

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

    return {
      MemberExpression(node) {
        if (
          node.object.type === 'Identifier' &&
          node.object.name === 'Effect' &&
          node.property.type === 'Identifier' &&
          fork.test(node.property.name)
        ) {
          context.report({ node, messageId: 'fork' })
        }
      },
    }
  },
})
