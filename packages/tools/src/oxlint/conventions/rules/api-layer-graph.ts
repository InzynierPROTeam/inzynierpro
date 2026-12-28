import { globSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { Predicate } from 'effect'
import { parseSync, Visitor } from 'oxc-parser'

import { classifyBackendPath } from '../../backend-source.ts'

export const layerFacts = (file: string, source: string) => {
  const { program, errors } = parseSync(file, source)

  if (errors.length) {
    throw new Error(file + ' ' + errors[0]?.message)
  }

  const imports = new Map<string, string>()
  const groups = new Set<string>()
  const uses: string[] = []
  const keys: string[] = []
  const implementations: string[] = []
  const constructions: string[] = []
  const localLayers = new Set<string>()

  for (const statement of program.body) {
    if (statement.type === 'ImportDeclaration' && statement.importKind !== 'type') {
      for (const specifier of statement.specifiers) {
        imports.set(specifier.local.name, statement.source.value)
      }
    }

    if (
      statement.type === 'ExportNamedDeclaration' &&
      statement.declaration?.type === 'VariableDeclaration'
    ) {
      for (const declaration of statement.declaration.declarations) {
        if (declaration.id.type === 'Identifier') {
          groups.add(declaration.id.name)
        }
      }
    }
  }

  const visitor = new Visitor({
    MemberExpression(node) {
      if (
        node.object.type === 'Identifier' &&
        !node.computed &&
        node.property.type === 'Identifier'
      ) {
        const path = imports.get(node.object.name)

        if (path) {
          uses.push(path + '#' + node.property.name)
        }
      }
    },
    ClassDeclaration(node) {
      const base = node.superClass

      if (base?.type !== 'CallExpression' || base.callee.type !== 'CallExpression') {
        return
      }

      const service = base.callee.callee
      const key = base.arguments[0]

      if (
        service.type === 'MemberExpression' &&
        service.object.type === 'Identifier' &&
        service.object.name === 'Context' &&
        service.property.type === 'Identifier' &&
        service.property.name === 'Service' &&
        key?.type === 'Literal' &&
        Predicate.isString(key.value)
      ) {
        keys.push(key.value)

        if (
          node.body.body.some(
            member =>
              member.type === 'PropertyDefinition' &&
              member.static &&
              member.key.type === 'Identifier' &&
              member.key.name === 'layer',
          )
        ) {
          localLayers.add(key.value)
        }
      }
    },
    CallExpression(node) {
      const { callee } = node
      const tag = node.arguments[0]

      if (
        callee.type === 'MemberExpression' &&
        callee.object.type === 'Identifier' &&
        callee.object.name === 'Context' &&
        callee.property.type === 'Identifier' &&
        ['Reference', 'Service'].includes(callee.property.name) &&
        tag?.type === 'Literal' &&
        Predicate.isString(tag.value)
      ) {
        keys.push(tag.value)
      }

      if (
        callee.type === 'MemberExpression' &&
        callee.object.type === 'Identifier' &&
        callee.property.type === 'Identifier' &&
        callee.property.name === 'of'
      ) {
        constructions.push(callee.object.name)
      }

      if (
        callee.type === 'MemberExpression' &&
        callee.object.type === 'Identifier' &&
        callee.object.name === 'Layer' &&
        callee.property.type === 'Identifier' &&
        ['effect', 'sync', 'succeed'].includes(callee.property.name) &&
        tag?.type === 'Identifier'
      ) {
        implementations.push(tag.name)
      }
    },
  })

  visitor.visit(program)

  return { groups, uses, keys, implementations, constructions, localLayers }
}

type Read = (file: string) => ReturnType<typeof layerFacts>

const rootFiles = ['layers.ts', 'worker.ts', 'http.ts']

const unusedGroups = (registry: string, groups: ReadonlySet<string>, roots: readonly string[]) => {
  const path = '~backend/' + registry.replace(/\.ts$/, '.js')

  return [...groups].flatMap(group =>
    roots.includes(path + '#' + group) ? [] : [registry + ' exports unused group ' + group],
  )
}

export const layerProblems = (root: string) => {
  const read = (file: string) => layerFacts(file, readFileSync(join(root, file), 'utf8'))

  const sources = globSync('{modules,workflows}/**/*.ts', { cwd: root })
    .map(file => file.replaceAll('\\', '/'))
    .filter(file => !/\.(test|spec)\.ts$/.test(file))
    .map(classifyBackendPath)
    .filter(source => !source.testing)

  return checkUnitLayerGraph(
    sources.map(source => source.path),
    read,
  )
}

export const checkUnitLayerGraph = (files: readonly string[], read: Read) => {
  const roots = rootFiles.flatMap(file => read(file).uses)
  const problems: string[] = []
  const identifiers = new Map<string, string>()
  const ports: Array<string> = []
  const adapters = new Map<string, Set<string>>()
  const registries = new Map<string, string[]>()
  const registrations: Array<{ file: string; unit: string; member: string }> = []

  for (const file of files) {
    const { layer, name } = classifyBackendPath(file)
    const unit = file.split('/').slice(0, 2).join('/')
    const facts = read(file)

    if (layer === 'entry' && name === 'layers') {
      registries.set(file, facts.uses)
      problems.push(...unusedGroups(file, facts.groups, roots))

      continue
    }

    for (const key of facts.keys) {
      const previous = identifiers.get(key)

      if (previous) {
        problems.push(file + ' duplicates ' + key + ' from ' + previous)
      }

      identifiers.set(key, file)

      if (layer === 'ports') {
        ports.push(unit + '/' + key.split('/').at(-1))
      }
    }

    if (layer === 'infrastructure') {
      for (const port of [...facts.implementations, ...facts.constructions]) {
        const key = unit + '/' + port

        adapters.set(key, (adapters.get(key) ?? new Set()).add(file))
      }
    }

    const registered =
      (layer === 'application' && facts.localLayers.size > 0) ||
      ((layer === 'infrastructure' || layer === 'http') && facts.groups.has('layer')) ||
      (layer === 'mcp' && name.endsWith('Tools'))

    if (registered) {
      registrations.push({ file, unit, member: 'layer' })
    }

    if (layer === 'jobs' && name.endsWith('Handler')) {
      registrations.push({ file, unit, member: 'handle' })
    }
  }

  for (const { file, unit, member } of registrations) {
    const registry = unit + '/layers.ts'
    const target = file.replace(unit + '/', './').replace(/\.ts$/, '.js#' + member)
    const uses = registries.get(registry)?.filter(path => path === target)

    if (uses?.length !== 1) {
      problems.push('Register ' + file + ' exactly once in ' + registry)
    }
  }

  for (const port of ports) {
    if (adapters.get(port)?.size !== 1) {
      problems.push('Expected exactly one adapter for the port ' + port)
    }
  }

  return problems
}
