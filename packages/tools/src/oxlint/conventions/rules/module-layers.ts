import { defineRule, type ESTree } from '@oxlint/plugins'

import { apiModuleDependencies } from '../../architecture-policy.ts'
import { backendAlias, legacyModuleSource } from '../../backend-source.ts'
import { apiFileRole } from '../../source-role-policy.ts'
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

const repositoryPort = /(?:^|\/)application\/(?:[^/]+\/)*[^/]*Repository\.js$/

const modulePath = /\/packages\/backend\/src\/modules\/([^/]+)\/(.+)$/

const backendSourceRoot = '/packages/backend/src/'

const middlewarePath =
  /\/packages\/backend\/src\/runtime\/http\/(?:Authentication|[A-Za-z0-9]+Middleware)(?:\.js)?$/

const libPath =
  /\/packages\/backend\/src\/(?:runtime\/|database\/(?:CursorPagination|OffsetPagination|Transaction|Migrator)(?:\.js)?$)/

const repositoryName = /Repository$/

const httpAdapter = /\/infrastructure\/(?:[^/]+\/)*Http[A-Z][A-Za-z0-9]*\.ts$/

const publicSource = /^\.\/(?:application|domain)\//

const entry = 'public.js'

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

  const path = source.startsWith(backendAlias)
    ? `${backendSourceRoot}${source.slice(backendAlias.length)}`
    : relativePath

  if (path === undefined) {
    return undefined
  }

  if (middlewarePath.test(path)) {
    return { kind: 'middleware' }
  }

  if (libPath.test(path)) {
    return { kind: 'lib' }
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
      inward:
        '{{layer}}/ must not import {{target}}: http → application → domain, and infrastructure implements application ports.',
      contracts:
        'Only http/ uses @inzpro/api-contracts. Map DTOs to module models in http/*Mappers.ts.',
      database:
        '{{layer}}/ must not know the database, types included. SQL belongs in infrastructure/ adapters and their failures are an InfrastructureError from ~backend/runtime/InfrastructureError.js.',
      repository:
        'http/ calls commands and queries. A repository is read and written by the application.',
      foreignRepository:
        'A repository is private to {{target}}. Call a command or an application service of that module.',
      transport: '{{layer}}/ must not use HTTP. Transport belongs in http/.',
      module:
        '{{module}} must not depend on {{target}}. Module dependencies follow apiModuleDependencies in packages/tools/src/oxlint/architecture-policy.ts and must stay acyclic.',
      surface: 'public.ts re-exports only from application/ and domain/.',
    },
  },
  create(context) {
    const filename = normalizedPath(context.filename)
    const match = legacyModuleSource(filename) === undefined ? null : filename.match(modulePath)

    if (match === null) {
      return {}
    }

    const ownModule = match[1] ?? ''
    const permittedModules = declaredModules[ownModule] ?? []

    if (match[2] === 'public.ts') {
      return {
        ExportNamedDeclaration(node) {
          if (node.source !== null && !publicSource.test(node.source.value)) {
            context.report({ node, messageId: 'surface' })
          }
        },
      }
    }

    if (match[2] === 'layers.ts') {
      return {
        ImportDeclaration(node) {
          const path = node.source.value
          const [binding] = node.specifiers
          const { role, adapter } = apiFileRole(path)

          const local =
            (binding?.type === 'ImportSpecifier' &&
              /^\.\/application\/[^/]+\.js$/.test(path) &&
              !adapter &&
              (role === 'service' || role === 'queue')) ||
            (binding?.type === 'ImportNamespaceSpecifier' &&
              /^\.\/infrastructure\/[^/]+\.js$/.test(path) &&
              adapter)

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

    if (match[2] === 'responses.ts') {
      return {}
    }

    const [folder, ...rest] = (match[2] ?? '').split('/')
    const test = /\.(?:test|spec)\.ts$/.test(filename)

    if (!isLayer(folder) || rest.length === 0) {
      return {
        Program(node) {
          context.report({ node, messageId: 'layer' })
        },
      }
    }

    const layer = folder

    const check = (
      node: ESTree.Node,
      source: string,
      names: ReadonlyArray<string>,
      typeOnly: boolean,
    ) => {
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

      if (
        target?.kind === 'layer' &&
        target.module !== ownModule &&
        (repositoryPort.test(source) || names.some(name => repositoryName.test(name)))
      ) {
        context.report({ node, messageId: 'foreignRepository', data: { target: target.module } })

        return
      }

      if (target?.kind === 'layer' && target.module !== ownModule && target.layer === entry) {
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
          httpAdapter.test(filename) &&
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

        const names = node.specifiers.flatMap(specifier =>
          specifier.type === 'ImportSpecifier' && specifier.imported.type === 'Identifier'
            ? [specifier.imported.name]
            : [],
        )

        check(node, node.source.value, names, typeOnly)
      },
      ExportNamedDeclaration(node) {
        if (!test && node.source !== null) {
          const names = node.specifiers.flatMap(specifier =>
            specifier.local.type === 'Identifier' ? [specifier.local.name] : [],
          )

          check(node, node.source.value, names, node.exportKind === 'type')
        }
      },
    }
  },
})
