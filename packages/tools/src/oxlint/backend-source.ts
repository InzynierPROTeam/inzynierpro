import { posix } from 'node:path'

import type { ESTree } from '@oxlint/plugins'
import { Predicate } from 'effect'
import type { Expression as OxcNode } from 'oxc-parser'

import { backendRoots, legacyModules, sharedResponseMapperPattern } from './architecture-policy.ts'

export type BackendUnit = {
  readonly kind: 'module' | 'workflow' | 'area' | 'entry'
  readonly name: string
}

export type BackendLayer =
  | 'domain'
  | 'ports'
  | 'application'
  | 'infrastructure'
  | 'http'
  | 'jobs'
  | 'testing'
  | 'shared-mapper'
  | 'entry'

const layerFolders: ReadonlyArray<BackendLayer> = [
  'domain',
  'application',
  'infrastructure',
  'http',
  'jobs',
  'testing',
]

const unitFileDepth = 3
const legacyTestFolder = 'testing/legacy/'
const testName = /(\.integration)?\.(?:test|spec)\.[cm]?[jt]sx?$/

export const classifyBackendPath = (path: string) => {
  const parts = path.split('/')
  const [top = '', second = '', third] = parts
  const inUnit = (top === 'modules' || top === 'workflows') && parts.length >= unitFileDepth
  const moduleKind = top === 'modules' ? 'module' : 'workflow'
  const areaUnit = { kind: 'area', name: top } as const
  const entryUnit = { kind: 'entry', name: '' } as const
  const looseUnit = parts.length === 1 ? entryUnit : areaUnit
  const unit: BackendUnit = inUnit ? { kind: moduleKind, name: second } : looseUnit
  const folderLayer = layerFolders.find(layer => layer === third)

  const moduleLayer: BackendLayer | undefined =
    parts.length === unitFileDepth ? 'entry' : folderLayer

  const ports = moduleLayer === 'application' && parts[3] === 'ports'

  const sharedMapper =
    moduleLayer === 'http' &&
    parts.length === unitFileDepth + 1 &&
    sharedResponseMapperPattern.test(parts[3] ?? '')

  const nestedLayer: BackendLayer | undefined = sharedMapper ? 'shared-mapper' : moduleLayer
  const layer: BackendLayer | undefined = ports ? 'ports' : nestedLayer

  const test = testName.exec(path)
  const testKind = test?.[1] === undefined ? 'unit' : 'integration'

  return {
    path,
    unit,
    layer: inUnit ? layer : undefined,
    name: (parts.at(-1) ?? '').replace(/\..*$/, ''),
    test: test === null ? undefined : testKind,
    testing: inUnit ? layer === 'testing' : top === 'testing',
    legacy:
      (unit.kind === 'module' && legacyModules.includes(unit.name)) ||
      path.startsWith(legacyTestFolder),
  } as const
}

export type BackendSource = ReturnType<typeof classifyBackendPath> & { readonly root: string }

export const backendSource = (filename: string): BackendSource | undefined => {
  const normalized = filename.replaceAll('\\', '/')

  for (const root of backendRoots) {
    const marker = `/${root}/src/`
    const start = normalized.lastIndexOf(marker)

    if (start >= 0) {
      return { root, ...classifyBackendPath(normalized.slice(start + marker.length)) }
    }
  }

  return undefined
}

export const rewrittenBackendSource = (filename: string) => {
  const source = backendSource(filename)

  return source?.legacy === false ? source : undefined
}

export const productionBackendSource = (filename: string) => {
  const source = rewrittenBackendSource(filename)

  return source?.test === undefined && source?.testing === false ? source : undefined
}

const isUnit = (source: BackendSource) =>
  source.unit.kind === 'module' || source.unit.kind === 'workflow'

export const productionUnitSource = (filename: string) => {
  const source = productionBackendSource(filename)

  return source !== undefined && isUnit(source) ? source : undefined
}

const sqlRuntimeFolder = /^runtime\/(?:storage|jobs)\//

export const sqlRuntimeSource = (filename: string) => {
  const source = productionBackendSource(filename)

  return source !== undefined && sqlRuntimeFolder.test(source.path) ? source : undefined
}

export const backendUnitSource = (filename: string) => {
  const source = backendSource(filename)

  return source !== undefined && isUnit(source) ? source : undefined
}

export const legacyModuleSource = (filename: string) => {
  const source = backendUnitSource(filename)

  return source?.legacy === true ? source : undefined
}

export const sharedOrLegacySource = (filename: string) => {
  const source = backendSource(filename)

  return source === undefined || (isUnit(source) && !source.legacy) ? undefined : source
}

export const backendAlias = '~backend/'

export const importedBackendPath = (filename: string, specifier: string) => {
  const normalized = filename.replaceAll('\\', '/')

  if (specifier.startsWith(backendAlias)) {
    return specifier.slice(backendAlias.length).replace(/\.js$/, '.ts')
  }

  if (!specifier.startsWith('.')) {
    return undefined
  }

  const resolved = posix.join(posix.dirname(normalized), specifier)
  const match = /\/packages\/backend\/src\/(.+)$/.exec(resolved)

  return match?.[1]?.replace(/\.js$/, '.ts')
}

export const staticSpecifier = (node: ESTree.Node | OxcNode) => {
  if (node.type === 'Literal') {
    return Predicate.isString(node.value) ? node.value : undefined
  }

  return node.type === 'TemplateLiteral' && node.expressions.length === 0
    ? (node.quasis[0]?.value.cooked ?? undefined)
    : undefined
}

type ImportCheck = (node: ESTree.Node, specifier: string, source: ESTree.Node) => void

export const importVisitor = (check: ImportCheck) => ({
  ImportDeclaration(node: ESTree.ImportDeclaration) {
    check(node, node.source.value, node.source)
  },
  ExportNamedDeclaration(node: ESTree.ExportNamedDeclaration) {
    if (node.source !== null) {
      check(node, node.source.value, node.source)
    }
  },
  ExportAllDeclaration(node: ESTree.ExportAllDeclaration) {
    check(node, node.source.value, node.source)
  },
  ImportExpression(node: ESTree.ImportExpression) {
    const specifier = staticSpecifier(node.source)

    if (specifier !== undefined) {
      check(node, specifier, node.source)
    }
  },
  TSImportEqualsDeclaration(node: ESTree.TSImportEqualsDeclaration) {
    if (node.moduleReference.type === 'TSExternalModuleReference') {
      const { expression } = node.moduleReference

      check(node, expression.value, expression)
    }
  },
  TSImportType(node: ESTree.TSImportType) {
    check(node, node.source.value, node.source)
  },
})
