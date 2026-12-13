import { defineRule, type ESTree } from '@oxlint/plugins'

import { baseName, isFrontendSource, normalizedPath } from './path.ts'

const hookName = /^use[A-Z0-9]/
const hooksFolder = /(?:\/src\/hooks\/|\/src\/features\/[^/]+\/hooks\/)/
const testFile = /\.(?:test|spec)\.[cm]?[jt]sx?$/

export const hooksInHooksFolderRule = defineRule({
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Keep application hooks in src/hooks or features/<feature>/hooks.',
    },
    schema: [],
    messages: {
      misplaced:
        'Move this hook into a hooks folder: src/hooks for app-wide hooks, features/<feature>/hooks for feature hooks.',
    },
  },
  create(context) {
    const path = normalizedPath(context.filename)

    if (!isFrontendSource(path) || hooksFolder.test(path)) {
      return {}
    }

    const report = (node: ESTree.Node) => context.report({ node, messageId: 'misplaced' })

    if (hookName.test(baseName(path))) {
      return { Program: report }
    }

    if (testFile.test(path)) {
      return {}
    }

    const reportHookName = (name: ESTree.Node | null) => {
      if (name?.type === 'Identifier' && hookName.test(name.name)) {
        report(name)
      }
    }

    return {
      FunctionDeclaration: node => reportHookName(node.id),
      VariableDeclarator: node => reportHookName(node.id),
    }
  },
})
