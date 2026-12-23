import { defineRule, type ESTree } from '@oxlint/plugins'

import { productionBackendSource } from '../../backend-source.ts'
import { memberPath } from './member-path.ts'

const effectfulExports = new Set(['Clock', 'Config', 'ConfigProvider', 'Random'])
const effectfulModules = /^effect\/(?:Clock|Config|ConfigProvider|Random|crypto(?:\/|$))/

const outsideWorld = new Set(['crypto', 'fetch', 'globalThis'])

const effectfulMembers = new Set([
  'Context.Reference',
  'Context.Service',
  'DateTime.now',
  'DateTime.nowAsDate',
  'DateTime.nowUnsafe',
  'Effect.clockWith',
  'Effect.promise',
  'Effect.sleep',
  'Effect.tryPromise',
  'Math.random',
  'performance.now',
])

export const pureDomainRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description:
        'Keep domain code free of the clock, randomness, configuration, promises and services, and domain and application code away from the process, network and global crypto.',
    },
    schema: [],
    messages: {
      impure:
        'domain/ only computes, and application/ reaches the outside through services. Take `{{name}}` as an argument or from a port or runtime service.',
    },
  },
  create(context) {
    const layer = productionBackendSource(context.filename)?.layer

    if (layer !== 'domain' && layer !== 'application' && layer !== 'ports') {
      return {}
    }

    const domain = layer === 'domain'
    const imported = new Map<string, string>()

    const report = (node: ESTree.Node, name: string) => {
      context.report({ node, messageId: 'impure', data: { name } })
    }

    const canonical = (path: string) => {
      const [head = '', ...rest] = path.split('.')

      return [imported.get(head) ?? head, ...rest].join('.')
    }

    const isForbidden = (path: string) => {
      const [head = '', ...members] = path.split('.')

      return (
        path === 'process.env' ||
        (members.length === 1 && outsideWorld.has(head)) ||
        (domain && effectfulMembers.has(path))
      )
    }

    const checkAlias = (node: ESTree.VariableDeclarator) => {
      const { id, init } = node

      if (init?.type !== 'Identifier' || !imported.has(init.name)) {
        return
      }

      const source = canonical(init.name)

      if (id.type === 'Identifier') {
        imported.set(id.name, source)

        return
      }

      for (const property of id.type === 'ObjectPattern' ? id.properties : []) {
        if (property.type === 'Property' && property.key.type === 'Identifier') {
          const path = `${source}.${property.key.name}`

          if (isForbidden(path)) {
            report(property, path)
          }
        }
      }
    }

    return {
      ImportDeclaration(node) {
        const source = node.source.value

        if (node.importKind === 'type') {
          return
        }

        if (domain && effectfulModules.test(source)) {
          report(node, source)

          return
        }

        const member = /^effect\/([A-Za-z]+)$/.exec(source)?.[1]

        for (const specifier of node.specifiers) {
          const name =
            specifier.type === 'ImportSpecifier' && specifier.imported.type === 'Identifier'
              ? specifier.imported.name
              : undefined

          if (member !== undefined) {
            imported.set(specifier.local.name, name === undefined ? member : `${member}.${name}`)

            if (name !== undefined && isForbidden(`${member}.${name}`)) {
              report(specifier, `${member}.${name}`)
            }
          } else if (source === 'effect' && name !== undefined) {
            imported.set(specifier.local.name, name)

            if (
              domain &&
              specifier.type === 'ImportSpecifier' &&
              specifier.importKind !== 'type' &&
              effectfulExports.has(name)
            ) {
              report(specifier, name)
            }
          }
        }
      },
      VariableDeclarator: checkAlias,
      CallExpression(node) {
        if (node.callee.type === 'Identifier' && node.callee.name === 'fetch') {
          report(node, 'fetch')
        }
      },
      MemberExpression(node) {
        const path = memberPath(node)

        if (path !== undefined && isForbidden(canonical(path))) {
          report(node, path)
        }
      },
    }
  },
})
