import { existsSync, readFileSync } from 'node:fs'

import { Predicate } from 'effect'
import {
  type BindingPattern,
  type Expression,
  type MemberExpression,
  parseSync,
  type Program,
  type Span,
  Visitor,
} from 'oxc-parser'

import { importedBackendPath, staticSpecifier } from '../../backend-source.ts'
import { apiFileRole } from '../../source-role-policy.ts'
import { importedFile } from './imported-file.ts'

const scheduler = /Scheduler(?:\.[cm]?[jt]s)?$/
const followed = /^(?:\.|~backend\/(?:modules|workflows)\/)/

const target = (importer: string, source: string) =>
  followed.test(source) ? importedFile(importer, source) : source

export const isCommand = (importer: string, source: string) =>
  apiFileRole(source).role === 'command' && target(importer, source).includes('/application/')

export const writes = (importer: string, source: string) => {
  const { role } = apiFileRole(source)

  return (
    role === 'repository' ||
    role === 'queue' ||
    role === 'job' ||
    isCommand(importer, source) ||
    scheduler.test(source)
  )
}

const guardedServices = [
  {
    tag: 'FileStorage',
    readable: new Set(['read', 'storedSize', 'signedGetUrl', 'signedDownloadUrl']),
  },
  {
    tag: 'StoredFiles',
    readable: new Set([
      'locations',
      'imageLocations',
      'image',
      'pdf',
      'findPending',
      'pendingUntil',
    ]),
  },
]

const readableRuntime = new Set([
  'InfrastructureError',
  'database/CursorPagination',
  'database/OffsetPagination',
  'storage/ContentAssetAddressesProjection',
  'storage/ContentAssetService',
  'storage/FileStorage',
  'storage/StoredFileModel',
  'storage/StoredFiles',
  'storage/UploadErrors',
  'storage/UploadRules',
])

export const runtimeWrite = (importer: string, source: string) => {
  const module = /^runtime\/(.+)\.ts$/.exec(importedBackendPath(importer, source) ?? '')?.[1]

  return module !== undefined && !module.endsWith('Reader') && !readableRuntime.has(module)
}

const serviceOf = (source: string) =>
  guardedServices.find(service => source.endsWith(`/${service.tag}.js`))

export const storageWrite = (program: Program) => {
  const tags = new Map<string, ReadonlySet<string>>()
  const instances = new Map<string, ReadonlySet<string>>()
  const references: Array<{ readonly name: string; readonly start: number }> = []
  const allowed = new Set<number>()
  const yields = new Map<number, ReadonlySet<string>>()
  const consumed = new Set<number>()
  let namespace = false

  const unwrapped = (node: Expression): Expression =>
    node.type === 'ParenthesizedExpression' ? unwrapped(node.expression) : node

  const declarators: Array<{ readonly id: BindingPattern; readonly init: Expression }> = []
  const members: Array<MemberExpression> = []
  const types: Array<Span> = []

  const typeOnly = (node: Span) => {
    types.push(node)
  }

  new Visitor({
    ImportDeclaration(node) {
      const service = serviceOf(node.source.value)

      for (const specifier of node.specifiers) {
        allowed.add(specifier.local.start)

        if (specifier.type === 'ImportSpecifier') {
          allowed.add(specifier.imported.start)
        }

        if (service === undefined || node.importKind === 'type') {
          continue
        }

        if (specifier.type === 'ImportNamespaceSpecifier') {
          namespace = true
        } else if (
          specifier.type === 'ImportSpecifier' &&
          specifier.imported.type === 'Identifier' &&
          specifier.imported.name === service.tag
        ) {
          tags.set(specifier.local.name, service.readable)
        }
      }
    },
    Identifier({ name, start }) {
      references.push({ name, start })
    },
    TSTypeAliasDeclaration: typeOnly,
    TSInterfaceDeclaration: typeOnly,
    TSTypeReference: typeOnly,
    TSTypeQuery: typeOnly,
    Property({ key, shorthand }) {
      if (!shorthand) {
        allowed.add(key.start)
      }
    },
    YieldExpression({ argument, delegate, start }) {
      const readable =
        delegate && argument?.type === 'Identifier' ? tags.get(argument.name) : undefined

      if (readable !== undefined && argument !== null) {
        allowed.add(argument.start)
        yields.set(start, readable)
      }
    },
    VariableDeclarator({ id, init }) {
      if (init !== null) {
        declarators.push({ id, init })
      }
    },
    MemberExpression(node) {
      members.push(node)

      if (!node.computed) {
        allowed.add(node.property.start)
      }
    },
  }).visit(program)

  for (const { id, init } of declarators) {
    const { start } = unwrapped(init)
    const readable = yields.get(start)

    if (readable !== undefined && id.type === 'Identifier') {
      instances.set(id.name, readable)
      allowed.add(id.start)
      consumed.add(start)
    }
  }

  for (const { computed, object, property } of members) {
    const target = unwrapped(object)
    const instance = target.type === 'Identifier' ? instances.get(target.name) : undefined
    const readable = instance ?? yields.get(target.start)

    if (!computed && property.type === 'Identifier' && readable?.has(property.name) === true) {
      allowed.add(target.start)
      consumed.add(target.start)
    }
  }

  return (
    namespace ||
    [...yields.keys()].some(start => !consumed.has(start)) ||
    references.some(
      ({ name, start }) =>
        (tags.has(name) || instances.has(name)) &&
        !allowed.has(start) &&
        !types.some(type => type.start <= start && start < type.end),
    )
  )
}

type Imported = ReadonlyArray<string> | undefined

export const importedNames = (
  specifiers: ReadonlyArray<{
    readonly type: string
    readonly importKind?: string | null
    readonly imported?: unknown
  }>,
): Imported => {
  const values = specifiers.filter(specifier => specifier.importKind !== 'type')

  const names = values.flatMap(({ imported }) =>
    Predicate.hasProperty(imported, 'name') && Predicate.isString(imported.name)
      ? [imported.name]
      : [],
  )

  return names.length === values.length && names.length > 0 ? names : undefined
}

type Reached = { readonly path: string; readonly names: Imported }

const importedBindings = (program: Program) => {
  const bindings = new Map<string, Reached>()

  for (const statement of program.body) {
    if (statement.type !== 'ImportDeclaration' || statement.importKind === 'type') {
      continue
    }

    const path = statement.source.value

    for (const specifier of statement.specifiers) {
      const names =
        specifier.type === 'ImportSpecifier' && specifier.imported.type === 'Identifier'
          ? [specifier.imported.name]
          : undefined

      bindings.set(specifier.local.name, { path, names })
    }
  }

  return bindings
}

const reexports = (program: Program, names: Imported): ReadonlyArray<Reached> => {
  const bindings = importedBindings(program)
  const wanted = (name: string) => names === undefined || names.includes(name)

  return program.body.flatMap(statement => {
    if (statement.type === 'ExportAllDeclaration' && statement.exportKind !== 'type') {
      const path = statement.source.value
      const namespace = statement.exported?.type === 'Identifier' ? statement.exported.name : ''

      if (namespace === '') {
        return [{ path, names }]
      }

      return wanted(namespace) ? [{ path, names: undefined }] : []
    }

    if (statement.type !== 'ExportNamedDeclaration' || statement.exportKind === 'type') {
      return []
    }

    return statement.specifiers.flatMap(({ exportKind, exported, local }) => {
      if (
        exportKind === 'type' ||
        exported.type !== 'Identifier' ||
        !wanted(exported.name) ||
        local.type !== 'Identifier'
      ) {
        return []
      }

      if (statement.source !== null) {
        return [{ path: statement.source.value, names: [local.name] }]
      }

      const binding = bindings.get(local.name)

      return binding === undefined ? [] : [binding]
    })
  })
}

export const valueImports = (program: Program) => {
  const paths = new Map<string, Imported>()

  const reach = (path: string, names: Imported) => {
    const previous = paths.get(path)
    const everything = names === undefined || (paths.has(path) && previous === undefined)

    paths.set(path, everything ? undefined : [...(previous ?? []), ...names])
  }

  const visitor = new Visitor({
    ImportDeclaration(node) {
      if (
        node.importKind !== 'type' &&
        (node.specifiers.length === 0 ||
          node.specifiers.some(s => s.type !== 'ImportSpecifier' || s.importKind !== 'type'))
      ) {
        reach(node.source.value, importedNames(node.specifiers))
      }
    },
    ExportNamedDeclaration(node) {
      if (node.source && node.exportKind !== 'type') {
        reach(node.source.value, undefined)
      }
    },
    ExportAllDeclaration(node) {
      reach(node.source.value, undefined)
    },
    ImportExpression(node) {
      const specifier = staticSpecifier(node.source)

      if (specifier !== undefined) {
        reach(specifier, undefined)
      }
    },
  })

  visitor.visit(program)

  return paths
}

const dependencies = (file: string) => {
  const { program } = parseSync(file, readFileSync(file, 'utf8'))

  const externalService =
    apiFileRole(file).role === 'service' &&
    program.body.some(
      statement =>
        statement.type === 'ExportNamedDeclaration' &&
        statement.declaration?.type === 'ClassDeclaration' &&
        statement.declaration.body.body.length === 0,
    )

  return { paths: valueImports(program), storage: storageWrite(program), externalService }
}

export const reachedSources = (
  filename: string,
  source: string,
  names?: Imported,
): ReadonlyArray<{ readonly importer: string; readonly source: string }> => {
  const file = followed.test(source) ? importedFile(filename, source) : ''

  if (!file.endsWith('/public.ts') || !existsSync(file)) {
    return [{ importer: filename, source }]
  }

  const { program } = parseSync(file, readFileSync(file, 'utf8'))

  return reexports(program, names).flatMap(reexport =>
    reachedSources(file, reexport.path, reexport.names),
  )
}

export const writeDependency = (
  filename: string,
  source: string,
  names?: Imported,
  seen = new Set<string>(),
): string[] | undefined => {
  if (writes(filename, source) || runtimeWrite(filename, source)) {
    return [source]
  }

  if (!followed.test(source)) {
    return
  }

  const file = importedFile(filename, source)
  const entry = file.endsWith('/public.ts')
  const visit = entry ? `${file}:${names?.join(',') ?? '*'}` : file

  if (
    !(entry || file.includes('/application/')) ||
    !file.endsWith('.ts') ||
    seen.has(visit) ||
    !existsSync(file)
  ) {
    return
  }

  seen.add(visit)

  if (entry) {
    const { program } = parseSync(file, readFileSync(file, 'utf8'))

    for (const reexport of reexports(program, names)) {
      const chain = writeDependency(file, reexport.path, reexport.names, seen)

      if (chain) {
        return [source, ...chain]
      }
    }

    return
  }

  const { paths, storage, externalService } = dependencies(file)

  if (externalService && !file.endsWith('/application/FileStorageService.ts')) {
    return [source]
  }

  if (storage) {
    return [source, 'FileStorage']
  }

  for (const [path, imported] of paths) {
    const chain = writeDependency(file, path, imported, seen)

    if (chain) {
      return [source, ...chain]
    }
  }
}
