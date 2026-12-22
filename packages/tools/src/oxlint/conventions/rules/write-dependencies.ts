import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

import { Predicate } from 'effect'
import { parseSync, type Program, Visitor } from 'oxc-parser'

import { apiFileRole } from '../../source-role-policy.ts'

export const writes = (path: string) => {
  const { role } = apiFileRole(path)

  return role === 'repository' || role === 'command' || role === 'queue' || role === 'job'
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

const dependencies = (file: string) => {
  const paths = new Set<string>()
  const { program } = parseSync(file, readFileSync(file, 'utf8'))

  const externalService =
    apiFileRole(file).role === 'service' &&
    program.body.some(
      statement =>
        statement.type === 'ExportNamedDeclaration' &&
        statement.declaration?.type === 'ClassDeclaration' &&
        statement.declaration.body.body.length === 0,
    )

  const visitor = new Visitor({
    ImportDeclaration(node) {
      if (
        node.importKind !== 'type' &&
        (node.specifiers.length === 0 ||
          node.specifiers.some(s => s.type !== 'ImportSpecifier' || s.importKind !== 'type'))
      ) {
        paths.add(node.source.value)
      }
    },
    ExportNamedDeclaration(node) {
      if (node.source && node.exportKind !== 'type') {
        paths.add(node.source.value)
      }
    },
    ExportAllDeclaration(node) {
      paths.add(node.source.value)
    },
    ImportExpression(node) {
      if (node.source.type === 'Literal' && Predicate.isString(node.source.value)) {
        paths.add(node.source.value)
      }
    },
  })

  visitor.visit(program)

  return { paths, storage: storageWrite(program), externalService }
}

export const writeDependency = (
  filename: string,
  source: string,
  seen = new Set<string>(),
): string[] | undefined => {
  if (writes(source)) {
    return [source]
  }

  if (!source.startsWith('.') && !source.startsWith('~backend/modules/')) {
    return
  }

  const root = filename.split('/modules/')[0] ?? ''

  const target = source.startsWith('~backend/')
    ? resolve(root, source.slice('~backend/'.length))
    : resolve(dirname(filename), source)

  const file = target.replace(/\.js$/, '.ts')

  if (
    !file.includes('/application/') ||
    !file.endsWith('.ts') ||
    seen.has(file) ||
    !existsSync(file)
  ) {
    return
  }

  seen.add(file)

  const { paths, storage, externalService } = dependencies(file)

  if (externalService && !file.endsWith('/application/FileStorageService.ts')) {
    return [source]
  }

  if (storage) {
    return [source, 'FileStorage']
  }

  for (const path of paths) {
    const chain = writeDependency(file, path, seen)

    if (chain) {
      return [source, ...chain]
    }
  }
}
