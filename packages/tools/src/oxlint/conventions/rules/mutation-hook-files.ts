import { defineRule, type ESTree } from '@oxlint/plugins'

import { baseName, isFrontendSource, normalizedPath } from './path.ts'

const mutationHookName = /^use[A-Z0-9]\w*Mutation$/
const testFile = /\.(?:test|spec)\.[cm]?[jt]sx?$/

export const mutationHookFilesRule = defineRule({
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Call useMutation once, in the useXMutation hook file of that mutation.',
    },
    schema: [],
    messages: {
      misplaced:
        'Move this mutation into its own hook file: features/<feature>/hooks/useXMutation.ts.',
      second: 'One mutation per hook file: move this one into its own useXMutation hook.',
    },
  },
  create(context) {
    const path = normalizedPath(context.filename)

    if (!isFrontendSource(path) || testFile.test(path)) {
      return {}
    }

    const inMutationHook = mutationHookName.test(baseName(path))
    let calls = 0

    return {
      CallExpression: (node: ESTree.CallExpression) => {
        if (node.callee.type !== 'Identifier' || node.callee.name !== 'useMutation') {
          return
        }

        calls += 1

        if (!inMutationHook) {
          context.report({ node, messageId: 'misplaced' })
        } else if (calls > 1) {
          context.report({ node, messageId: 'second' })
        }
      },
    }
  },
})
