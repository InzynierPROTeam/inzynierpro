import { dirname } from 'node:path'

import { defineRule } from '@oxlint/plugins'

import { layerProblems } from './api-layer-graph.ts'
import { normalizedPath } from './path.ts'

export const layerRegistrationRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description: 'Verify module registration, port implementations and unique service keys.',
    },
    schema: [],
    messages: { registration: '{{problem}}' },
  },
  create(context) {
    const file = normalizedPath(context.filename)

    if (!file.endsWith('/packages/backend/src/layers.ts')) {
      return {}
    }

    return {
      Program(node) {
        for (const problem of layerProblems(dirname(file))) {
          context.report({ node, messageId: 'registration', data: { problem } })
        }
      },
    }
  },
})
