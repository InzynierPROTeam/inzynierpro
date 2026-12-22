import { existsSync } from 'node:fs'

import { defineRule } from '@oxlint/plugins'

import { rewrittenBackendSource } from '../../backend-source.ts'

const testSuffix = /(?:\.integration)?\.test(?=\.ts$)/

export const testPlacementRule = defineRule({
  meta: {
    type: 'problem',
    docs: { description: 'Keep a backend test beside the file it is named after.' },
    schema: [],
    messages: {
      sibling:
        'There is no {{sibling}} beside this test. Name a test after the file it tests, or move a scenario test to testing/.',
    },
  },
  create(context) {
    const source = rewrittenBackendSource(context.filename)

    if (source === undefined || source.test === undefined || source.testing) {
      return {}
    }

    const sibling = context.filename.replace(testSuffix, '')

    return {
      Program(node) {
        if (!existsSync(sibling)) {
          const name = sibling.replaceAll('\\', '/').split('/').at(-1) ?? ''

          context.report({ node, messageId: 'sibling', data: { sibling: name } })
        }
      },
    }
  },
})
