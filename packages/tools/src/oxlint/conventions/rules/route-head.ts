import { existsSync } from 'node:fs'

import { defineRule, type ESTree } from '@oxlint/plugins'

import { normalizedPath } from './path.ts'

const routeFile = /\/apps\/[^/]+\/src\/routes\/(?:.*\/)?(?!(?:__root|route)\.tsx$)[^/]+\.tsx$/

const isLayout = (filename: string) => existsSync(filename.replace(/\.tsx$/, ''))

const keyName = (property: ESTree.ObjectExpression['properties'][number]) =>
  property.type === 'Property' && property.key.type === 'Identifier' ? property.key.name : undefined

export const routeHeadRule = defineRule({
  meta: {
    type: 'problem',
    docs: { description: 'Every page route sets its SEO metadata.' },
    schema: [],
    messages: {
      head: 'Set `head` on this page route with the `seo` helper from the application’s `config/app.ts`.',
    },
  },
  create(context) {
    const filename = normalizedPath(context.filename)

    if (!routeFile.test(filename) || isLayout(filename)) {
      return {}
    }

    return {
      CallExpression(node) {
        const factory = node.callee
        const options = node.arguments[0]

        if (
          factory.type !== 'CallExpression' ||
          factory.callee.type !== 'Identifier' ||
          factory.callee.name !== 'createFileRoute' ||
          options?.type !== 'ObjectExpression'
        ) {
          return
        }

        const names = new Set(options.properties.map(keyName))

        if (names.has('component') && !names.has('head')) {
          context.report({ node: options, messageId: 'head' })
        }
      },
    }
  },
})
