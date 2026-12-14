import { defineRule, type ESTree } from '@oxlint/plugins'

import { apiModuleDependencies } from '../../architecture-policy.ts'
import { apiLayerRoles } from '../../source-role-policy.ts'
import { normalizedPath } from './path.ts'

const layers = ['domain', 'application', 'infrastructure', 'http'] as const

type Layer = (typeof layers)[number]

const isLayer = (value: string | undefined): value is Layer => layers.some(layer => layer === value)

const allowedLayers: Record<Layer, ReadonlyArray<Layer>> = {
  domain: ['domain'],
  application: ['domain', 'application'],
  infrastructure: ['domain', 'application', 'infrastructure'],
  http: layers,
}

const declaredModules: Record<string, ReadonlyArray<string>> = apiModuleDependencies

const databaseImport = /^effect\/(?:sql|persistence)(?:\/|$)/

const repositoryPort = /(?:^|\/)application\/(?:[^/]+\/)*[^/]+\.repository\.js$/

const modulePath = /\/apps\/api\/src\/modules\/([^/]+)\/(.+)$/

type Target =
  | { readonly kind: 'layer'; readonly module: string; readonly layer: string }
  | { readonly kind: 'lib' }
  | { readonly kind: 'middleware' }
  | { readonly kind: 'contracts' }
  | { readonly kind: 'database' }
  | { readonly kind: 'transport' }
  | undefined

const resolveRelative = (directory: string, specifier: string) => {
  const parts = directory.split('/')

  for (const part of specifier.split('/')) {
    if (part === '..') {
      parts.pop()
    } else if (part !== '.') {
      parts.push(part)
    }
  }

  return parts.join('/')
}

const targetOf = (filename: string, source: string): Target => {
  if (source.startsWith('@inzpro/api-contracts')) {
    return { kind: 'contracts' }
  }

  if (databaseImport.test(source)) {
    return { kind: 'database' }
  }

  if (/^effect\/(?:http|http-api)(?:\/|$)/.test(source)) {
    return { kind: 'transport' }
  }

  const relativePath = source.startsWith('.')
    ? resolveRelative(filename.slice(0, filename.lastIndexOf('/')), source)
    : undefined

  const path = source.startsWith('~api/')
    ? `/apps/api/src/${source.slice('~api/'.length)}`
    : relativePath

  if (path === undefined) {
    return undefined
  }

  if (/\/apps\/api\/src\/lib\//.test(path)) {
    return { kind: 'lib' }
  }

  if (/\/apps\/api\/src\/middleware\//.test(path)) {
    return { kind: 'middleware' }
  }

  const match = path.match(modulePath)

  return match === null
    ? undefined
    : { kind: 'layer', module: match[1] ?? '', layer: match[2]?.split('/')[0] ?? '' }
}

export const moduleLayersRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description:
        'Place API module files in domain/application/infrastructure/http folders and keep dependencies pointing inward.',
    },
    schema: [],
    messages: {
      layer:
        'Place module files in a layer folder: domain/, application/, infrastructure/ or http/.',
      role: '{{layer}}/ holds {{roles}}.',
      inward:
        '{{layer}}/ must not import {{target}}: http → application → domain, and infrastructure implements application ports.',
      contracts:
        'Only http/ uses @inzpro/api-contracts. Map DTOs to module models in http/mappers.ts.',
      database:
        '{{layer}}/ must not know the database, types included. SQL belongs in infrastructure/ adapters and their failures are a StorageFailure from ~api/lib/storage-failure.js.',
      repository:
        'http/ calls commands and queries. A repository is read and written by the application.',
      foreignRepository:
        'A repository is private to {{target}}. Call a command or an application service of that module.',
      transport: '{{layer}}/ must not use HTTP. Transport belongs in http/.',
      module:
        '{{module}} must not depend on {{target}}. Module dependencies follow apiModuleDependencies in packages/tools/src/oxlint/architecture-policy.ts and must stay acyclic.',
      undeclared:
        'Declare module {{module}} and its dependencies in apiModuleDependencies (packages/tools/src/oxlint/architecture-policy.ts).',
    },
  },
  create(context) {
    const filename = normalizedPath(context.filename)
    const match = filename.match(modulePath)

    if (match === null) {
      return {}
    }

    const ownModule = match[1] ?? ''
    const permittedModules = declaredModules[ownModule]

    if (permittedModules === undefined) {
      return {
        Program(node) {
          context.report({ node, messageId: 'undeclared', data: { module: ownModule } })
        },
      }
    }

    if (match[2] === 'layers.ts') {
      return {
        ImportDeclaration(node) {
          const path = node.source.value
          const [binding] = node.specifiers

          const local =
            (binding?.type === 'ImportSpecifier' &&
              /^\.\/application\/[^.]+\.(?:service|queue)\.js$/.test(path)) ||
            (binding?.type === 'ImportNamespaceSpecifier' &&
              /^\.\/infrastructure\/[^.]+\.(?:port|reader|repository)\.\w+\.js$/.test(path))

          if (path !== 'effect' && (!local || node.specifiers.length !== 1)) {
            context.report({
              node,
              messageId: 'inward',
              data: { layer: 'layers.ts', target: node.source.value },
            })
          }
        },
      }
    }

    const [folder, ...rest] = (match[2] ?? '').split('/')
    const name = rest.at(-1) ?? ''
    const test = /\.(?:test|spec)\.ts$/.test(filename)

    if (!isLayer(folder) || rest.length === 0) {
      return {
        Program(node) {
          context.report({ node, messageId: 'layer' })
        },
      }
    }

    const layer = folder

    const check = (node: ESTree.Node, source: string, typeOnly: boolean) => {
      const target = targetOf(filename, source)

      if (
        target?.kind === 'layer' &&
        target.module !== ownModule &&
        !permittedModules.includes(target.module)
      ) {
        context.report({
          node,
          messageId: 'module',
          data: { module: ownModule, target: target.module },
        })

        return
      }

      if (target?.kind === 'layer' && target.module !== ownModule && repositoryPort.test(source)) {
        context.report({ node, messageId: 'foreignRepository', data: { target: target.module } })

        return
      }

      if (layer === 'http' && !typeOnly && repositoryPort.test(source)) {
        context.report({ node, messageId: 'repository' })
      }

      if (target === undefined || layer === 'http') {
        return
      }

      if (target.kind === 'contracts') {
        context.report({ node, messageId: 'contracts' })
      } else if (target.kind === 'transport' || target.kind === 'middleware') {
        if (!(
          layer === 'infrastructure' &&
          filename.endsWith('.http.ts') &&
          (source === 'effect/http' || source.startsWith('effect/http/'))
        )) {
          context.report({ node, messageId: 'transport', data: { layer } })
        }
      } else if (target.kind === 'database') {
        if (layer !== 'infrastructure') {
          context.report({ node, messageId: 'database', data: { layer } })
        }
      } else if (target.kind === 'lib') {
        if (layer === 'domain') {
          context.report({ node, messageId: 'inward', data: { layer, target: 'lib/' } })
        }
      } else if (
        !isLayer(target.layer) ||
        !allowedLayers[layer].includes(target.layer) ||
        (target.layer === 'infrastructure' && target.module !== ownModule)
      ) {
        context.report({
          node,
          messageId: 'inward',
          data: { layer, target: `${target.module}/${target.layer}/` },
        })
      }
    }

    return {
      Program(node) {
        if (!test && !apiLayerRoles[layer].pattern.test(name)) {
          context.report({
            node,
            messageId: 'role',
            data: { layer, roles: apiLayerRoles[layer].description },
          })
        }
      },
      ImportDeclaration(node) {
        if (test) {
          return
        }

        const typeOnly =
          node.importKind === 'type' ||
          (node.specifiers.length > 0 &&
            node.specifiers.every(
              specifier => specifier.type === 'ImportSpecifier' && specifier.importKind === 'type',
            ))

        check(node, node.source.value, typeOnly)
      },
      ExportNamedDeclaration(node) {
        if (!test && node.source !== null) {
          check(node, node.source.value, node.exportKind === 'type')
        }
      },
    }
  },
})
