import { defineRule, type ESTree } from '@oxlint/plugins'

import { temporaryPublicPorts } from '../../architecture-policy.ts'
import { backendSource, importedBackendPath } from '../../backend-source.ts'

const privateName = /^Sql[A-Z]|(?:Repository|Reader|Statements)$/
const repositoryName = /Repository$/
const privatePaths = /^(?:application\/ports|infrastructure|http|jobs|testing)\//

const exportedName = (name: ESTree.ModuleExportName) =>
  name.type === 'Identifier' ? name.name : name.value

export const publicExportsRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description: 'Keep a module public.ts a list of named exports of what others may use.',
    },
    schema: [],
    messages: {
      wildcard: 'public.ts names each export. `export *` publishes whatever a file gains later.',
      direct: 'public.ts only lists exports, each as `export { Name } from "./…"`.',
      foreign: 'public.ts exports files of its own module only.',
      private:
        '{{name}} does not belong in public.ts. It exports nothing from application/ports/, infrastructure/, http/, jobs/ or testing/, and no repository, reader or statements.',
    },
  },
  create(context) {
    const source = backendSource(context.filename)

    if (source?.layer !== 'entry' || source.name !== 'public' || source.test !== undefined) {
      return {}
    }

    if (source.legacy) {
      return {
        ExportNamedDeclaration(node) {
          const name = node.specifiers
            .map(specifier => exportedName(specifier.local))
            .find(exported => repositoryName.test(exported))

          if (name !== undefined) {
            context.report({ node, messageId: 'private', data: { name } })
          }
        },
      }
    }

    const root = source.path.slice(0, -'public.ts'.length)

    return {
      ExportAllDeclaration(node) {
        context.report({ node, messageId: 'wildcard' })
      },
      ExportDefaultDeclaration(node) {
        context.report({ node, messageId: 'direct' })
      },
      ExportNamedDeclaration(node) {
        if (node.source === null) {
          context.report({ node, messageId: 'direct' })

          return
        }

        const path = importedBackendPath(context.filename, node.source.value)

        if (path === undefined || !path.startsWith(root)) {
          context.report({ node, messageId: 'foreign' })

          return
        }

        const inside = path.slice(root.length)
        const file = inside.split('/').at(-1)?.replace(/\..*$/, '') ?? ''
        const names = node.specifiers.map(specifier => exportedName(specifier.local))

        if (temporaryPublicPorts.some(({ port }) => port === path)) {
          return
        }

        const hidden = privatePaths.test(inside)
          ? inside
          : [file, ...names].find(name => privateName.test(name))

        if (hidden !== undefined) {
          context.report({ node, messageId: 'private', data: { name: hidden } })
        }
      },
    }
  },
})
