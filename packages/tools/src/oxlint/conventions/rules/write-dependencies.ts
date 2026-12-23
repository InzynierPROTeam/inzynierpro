import { existsSync, readFileSync } from 'node:fs'

import { Predicate } from 'effect'
import { parseSync, type Program, Visitor } from 'oxc-parser'

import { staticSpecifier } from '../../backend-source.ts'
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

const readableStorage = new Set(['read', 'storedSize', 'signedGetUrl', 'signedDownloadUrl'])

export const storageWrite = (program: Program) => {
  const tags = new Set<string>()
  const instances = new Set<string>()
  let write = false

  const visitor = new Visitor({
    ImportDeclaration(node) {
      if (!node.source.value.endsWith('/FileStorageService.js') || node.importKind === 'type') {
        return
      }

      for (const specifier of node.specifiers) {
        if (specifier.type === 'ImportNamespaceSpecifier') {
          write = true
        } else if (
          specifier.type === 'ImportSpecifier' &&
          specifier.imported.type === 'Identifier' &&
          specifier.imported.name === 'FileStorage'
        ) {
          tags.add(specifier.local.name)
        }
      }
    },
    VariableDeclarator(node) {
      const value = node.init
      const tag = value?.type === 'YieldExpression' ? value.argument : undefined

      if (
        (tag?.type === 'Identifier' && tags.has(tag.name)) ||
        (value?.type === 'Identifier' && instances.has(value.name))
      ) {
        if (node.id.type === 'Identifier') {
          instances.add(node.id.name)
        } else {
          write = true
        }
      }
    },
    MemberExpression(node) {
      if (
        node.object.type === 'Identifier' &&
        (tags.has(node.object.name) ||
          (instances.has(node.object.name) &&
            (node.computed ||
              node.property.type !== 'Identifier' ||
              !readableStorage.has(node.property.name))))
      ) {
        write = true
      }
    },
  })

  visitor.visit(program)

  return write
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
  if (writes(filename, source)) {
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
