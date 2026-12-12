import { defineRule } from '@oxlint/plugins'

import { isFrontendSource, normalizedPath } from './path.ts'

const container = /^@inzpro\/ui\/components\/containers\/suspense-/
const boundary = /\/src\/components\/SuspenseQueryBoundary\.tsx$/

export const appSuspenseBoundaryRule = defineRule({
  meta: {
    type: 'problem',
    docs: { description: 'Load data through the application’s own Suspense boundary.' },
    schema: [],
    messages: {
      boundary:
        'Import from the application’s components/SuspenseQueryBoundary, which supplies its error and empty states.',
    },
  },
  create(context) {
    if (!isFrontendSource(context.filename) || boundary.test(normalizedPath(context.filename))) {
      return {}
    }

    return {
      ImportDeclaration(node) {
        const typesOnly =
          node.importKind === 'type' ||
          (node.specifiers.length > 0 &&
            node.specifiers.every(
              specifier => specifier.type === 'ImportSpecifier' && specifier.importKind === 'type',
            ))

        if (container.test(node.source.value) && !typesOnly) {
          context.report({ node, messageId: 'boundary' })
        }
      },
    }
  },
})
