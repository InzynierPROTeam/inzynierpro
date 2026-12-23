import { existsSync, readFileSync } from 'node:fs'

import { Predicate } from 'effect'
import { parseSync, type Program, Visitor } from 'oxc-parser'

import { apiFileRole } from '../../source-role-policy.ts'
import { importedFile } from './imported-file.ts'

const scheduler = /Scheduler(?:\.[cm]?[jt]s)?$/

export const writes = (path: string) => {
  const { role } = apiFileRole(path)

  return (
    role === 'repository' ||
    role === 'command' ||
    role === 'queue' ||
    role === 'job' ||
    scheduler.test(path)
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

const followed = /^(?:\.|~backend\/(?:modules|workflows)\/)/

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

const reexports = (program: Program, names: Imported) =>
  program.body.flatMap(statement => {
    if (
      statement.type !== 'ExportNamedDeclaration' ||
      statement.source === null ||
      statement.exportKind === 'type'
    ) {
      return []
    }

    const { value } = statement.source

    const reached = statement.specifiers.filter(
      specifier =>
        specifier.exportKind !== 'type' &&
        (names === undefined ||
          (specifier.exported.type === 'Identifier' && names.includes(specifier.exported.name))),
    )

    return reached.map(specifier => ({
      path: value,
      names: specifier.local.type === 'Identifier' ? [specifier.local.name] : undefined,
    }))
  })

const dependencies = (file: string) => {
  const paths = new Map<string, Imported>()
  const { program } = parseSync(file, readFileSync(file, 'utf8'))

  const externalService =
    apiFileRole(file).role === 'service' &&
    program.body.some(
      statement =>
        statement.type === 'ExportNamedDeclaration' &&
        statement.declaration?.type === 'ClassDeclaration' &&
        statement.declaration.body.body.length === 0,
    )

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
      if (node.source.type === 'Literal' && Predicate.isString(node.source.value)) {
        reach(node.source.value, undefined)
      }
    },
  })

  visitor.visit(program)

  return { paths, storage: storageWrite(program), externalService }
}

export const reachedSources = (
  filename: string,
  source: string,
  names?: Imported,
): ReadonlyArray<string> => {
  const file = followed.test(source) ? importedFile(filename, source) : ''

  if (!file.endsWith('/public.ts') || !existsSync(file)) {
    return [source]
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
  if (writes(source)) {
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
