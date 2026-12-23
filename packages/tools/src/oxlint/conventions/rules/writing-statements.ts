import { existsSync, readFileSync } from 'node:fs'

import {
  type ArrowFunctionExpression,
  type BindingPattern,
  type CallExpression,
  type Expression,
  type Function as FunctionNode,
  type ImportDeclaration,
  type ObjectExpression,
  parseSync,
  type Span,
  Visitor,
} from 'oxc-parser'

import { importedFile } from './imported-file.ts'

export type Entity = {
  readonly writes: (seen: Set<Entity>) => boolean
  readonly member?: (name: string) => Entity | undefined
}

type Value = () => Entity

type Scope = Map<string, Value>

type Exports = ReadonlyMap<string, Value>

type FunctionLike = FunctionNode | ArrowFunctionExpression

export const statementsModule = /Statements\.js$/

const writeClause =
  /\b(?:INSERT\s+INTO|DELETE\s+FROM|MERGE\s+INTO|TRUNCATE)\b|\bUPDATE\s+(?:ONLY\s+)?[?\w]/

const rowLock = /\bFOR\s+(?:NO\s+KEY\s+)?UPDATE\b(?:\s+OF\s+\w+)?/g

const factoryWrappers: ReadonlyMap<string, number> = new Map([
  ['Effect.gen', 0],
  ['Effect.fnUntraced', 0],
  ['Effect.map', 1],
])

const nothing: Entity = { writes: () => false }

const reaches = (entity: Entity, seen: Set<Entity>): boolean => {
  if (seen.has(entity)) {
    return false
  }

  seen.add(entity)

  return entity.writes(seen)
}

export const writesTo = (entity: Entity) => reaches(entity, new Set())

const memberOf = (owner: Entity, name: string | undefined): Entity =>
  (name === undefined ? undefined : owner.member?.(name)) ?? {
    writes: seen => reaches(owner, seen),
  }

export const namespaceOf = (exports: Exports): Entity => ({
  writes: () => false,
  member: name => exports.get(name)?.(),
})

const lazy = (make: Value): Value => {
  let made: Entity | undefined
  let pending = false

  return () => {
    if (made === undefined && !pending) {
      pending = true
      made = make()
    }

    return made ?? nothing
  }
}

const firstMember = (owners: ReadonlyArray<Value>, name: string) => {
  for (const owner of owners) {
    const member = owner().member?.(name)

    if (member !== undefined) {
      return member
    }
  }

  return undefined
}

const key = ({ start, end }: Span) => `${start}:${end}`

const within = (outer: Span, inner: Span) => inner.start >= outer.start && inner.end <= outer.end

const nameOf = (node: { readonly type: string; readonly name?: unknown; value?: unknown }) =>
  node.type === 'Identifier' ? String(node.name) : String(node.value)

const analyse = (file: string, cache: Map<string, Exports>): Exports => {
  const known = cache.get(file)

  if (known !== undefined) {
    return known
  }

  const exports = new Map<string, Value>()

  cache.set(file, exports)

  if (!existsSync(file)) {
    return exports
  }

  const { program } = parseSync(file, readFileSync(file, 'utf8'), { preserveParens: false })
  const moduleScope: Scope = new Map()
  const scopes: Array<Scope> = [moduleScope]
  const functions: Array<Array<Expression>> = []
  const returns = new Map<number, Array<Expression>>()
  const visible = new Map<number, ReadonlyArray<Scope>>()
  const references: Array<Span & { readonly value: Value }> = []
  const templates: Array<Span> = []
  const types: Array<Span> = []
  const ignored = new Set<string>()
  const covered = new Set<string>()

  const writesIn = (node: Span, seen: Set<Entity>) =>
    templates.some(template => within(node, template)) ||
    references.some(
      reference =>
        within(node, reference) &&
        !covered.has(key(reference)) &&
        !ignored.has(key(reference)) &&
        !types.some(type => within(type, reference)) &&
        reaches(reference.value(), seen),
    )

  const opaque = (node: Span): Entity => ({ writes: seen => writesIn(node, seen) })

  const lookup = (name: string, start: number) =>
    visible
      .get(start)
      ?.findLast(scope => scope.has(name))
      ?.get(name)?.() ?? nothing

  const functionOf = (node: FunctionLike): Entity => {
    const returned =
      node.body !== null && node.body.type !== 'BlockStatement'
        ? [node.body]
        : (returns.get(node.start) ?? [])

    const products = returned.map(evaluate)

    if (products.length === 0 || products.some(product => product.member === undefined)) {
      return opaque(node)
    }

    const owners = products.map(product => () => product)

    return { writes: () => false, member: name => firstMember(owners, name) }
  }

  const objectOf = (node: ObjectExpression): Entity => {
    const members = new Map<string, Value>()
    const spreads: Array<Value> = []

    for (const property of node.properties) {
      if (property.type === 'SpreadElement') {
        spreads.push(lazy(() => evaluate(property.argument)))
      } else if (!property.computed) {
        const { value } = property

        members.set(
          nameOf(property.key),
          lazy(() =>
            value.type === 'ArrowFunctionExpression' || value.type === 'FunctionExpression'
              ? opaque(value)
              : evaluate(value),
          ),
        )
      }
    }

    return {
      writes: seen => [...members.values()].some(member => reaches(member(), seen)),
      member: name => members.get(name)?.() ?? firstMember(spreads, name),
    }
  }

  const callOf = (node: CallExpression): Entity => {
    const { callee } = node

    if (callee.type === 'MemberExpression' && !callee.computed) {
      if (callee.property.name === 'pipe') {
        return evaluate(callee.object)
      }

      const path =
        callee.object.type === 'Identifier' ? `${callee.object.name}.${callee.property.name}` : ''

      const position = factoryWrappers.get(path)
      const wrapped = position === undefined ? undefined : node.arguments[position]

      if (wrapped !== undefined && wrapped.type !== 'SpreadElement') {
        const inner = evaluate(wrapped)

        return inner.member === undefined ? opaque(node) : inner
      }
    }

    const target = evaluate(callee)

    return target.member === undefined ? opaque(node) : target
  }

  function evaluate(node: Expression): Entity {
    switch (node.type) {
      case 'Identifier':
        return lookup(node.name, node.start)
      case 'MemberExpression':
        return memberOf(
          evaluate(node.object),
          !node.computed || node.property.type === 'Literal' ? nameOf(node.property) : undefined,
        )
      case 'ObjectExpression':
        return objectOf(node)
      case 'ArrowFunctionExpression':
      case 'FunctionExpression':
        return functionOf(node)
      case 'CallExpression':
        return callOf(node)
      case 'YieldExpression':
        return node.argument === null ? nothing : evaluate(node.argument)
      case 'TSAsExpression':
      case 'TSSatisfiesExpression':
      case 'TSNonNullExpression':
        return evaluate(node.expression)
      default:
        return opaque(node)
    }
  }

  const declare = (pattern: BindingPattern, value: Value) => {
    switch (pattern.type) {
      case 'Identifier':
        ignored.add(key(pattern))
        scopes.at(-1)?.set(pattern.name, lazy(value))

        return
      case 'ObjectPattern':
        for (const property of pattern.properties) {
          if (property.type === 'RestElement') {
            declare(property.argument, value)
          } else {
            declare(property.value, () => memberOf(value(), nameOf(property.key)))
          }
        }

        return
      case 'ArrayPattern':
        for (const element of pattern.elements) {
          if (element !== null) {
            declare(element.type === 'RestElement' ? element.argument : element, value)
          }
        }

        return
      case 'AssignmentPattern':
        declare(pattern.left, value)
    }
  }

  const enterScope = () => {
    scopes.push(new Map())
  }

  const leaveScope = () => {
    scopes.pop()
  }

  const enterFunction = (node: FunctionLike) => {
    const returned: Array<Expression> = []

    returns.set(node.start, returned)
    functions.push(returned)
    enterScope()

    for (const parameter of node.params) {
      if (parameter.type === 'RestElement') {
        declare(parameter.argument, () => nothing)
      } else if (parameter.type !== 'TSParameterProperty') {
        declare(parameter, () => nothing)
      }
    }
  }

  const leaveFunction = () => {
    functions.pop()
    leaveScope()
  }

  const declareImports = (node: ImportDeclaration) => {
    const { value } = node.source

    const from =
      node.importKind !== 'type' && statementsModule.test(value)
        ? analyse(importedFile(file, value), cache)
        : undefined

    for (const specifier of node.specifiers) {
      ignored.add(key(specifier.local))

      if (specifier.type === 'ImportNamespaceSpecifier' && from !== undefined) {
        moduleScope.set(specifier.local.name, () => namespaceOf(from))
      } else if (specifier.type === 'ImportSpecifier') {
        const name = nameOf(specifier.imported)

        moduleScope.set(specifier.local.name, () => from?.get(name)?.() ?? nothing)
      }
    }
  }

  const typeRange = (node: Span) => {
    types.push(node)
  }

  new Visitor({
    ImportDeclaration: declareImports,
    BlockStatement: enterScope,
    'BlockStatement:exit': leaveScope,
    ForStatement: enterScope,
    'ForStatement:exit': leaveScope,
    ForOfStatement: enterScope,
    'ForOfStatement:exit': leaveScope,
    ForInStatement: enterScope,
    'ForInStatement:exit': leaveScope,
    CatchClause(node) {
      enterScope()

      if (node.param !== null) {
        declare(node.param, () => nothing)
      }
    },
    'CatchClause:exit': leaveScope,
    FunctionDeclaration(node) {
      if (node.id !== null) {
        ignored.add(key(node.id))
        scopes.at(-1)?.set(
          node.id.name,
          lazy(() => functionOf(node)),
        )
      }

      enterFunction(node)
    },
    'FunctionDeclaration:exit': leaveFunction,
    FunctionExpression: enterFunction,
    'FunctionExpression:exit': leaveFunction,
    ArrowFunctionExpression: enterFunction,
    'ArrowFunctionExpression:exit': leaveFunction,
    ReturnStatement(node) {
      if (node.argument !== null) {
        functions.at(-1)?.push(node.argument)
      }
    },
    VariableDeclarator(node) {
      const { init } = node

      declare(node.id, () => (init === null ? nothing : evaluate(init)))
    },
    Property(node) {
      if (!node.computed && !node.shorthand) {
        ignored.add(key(node.key))
      }
    },
    MemberExpression(node) {
      references.push({ start: node.start, end: node.end, value: () => evaluate(node) })
      covered.add(key(node.object))

      if (!node.computed) {
        ignored.add(key(node.property))
      }
    },
    Identifier(node) {
      const { start, end, name } = node

      visible.set(start, [...scopes])
      references.push({ start, end, value: () => lookup(name, start) })
    },
    TemplateLiteral(node) {
      const text = node.quasis.map(quasi => quasi.value.raw).join('?')

      if (writeClause.test(text.replaceAll(rowLock, ''))) {
        templates.push(node)
      }
    },
    TSTypeAnnotation: typeRange,
    TSTypeReference: typeRange,
    TSTypeQuery: typeRange,
  }).visit(program)

  const exportLocal = (exported: string, local: string) => {
    const value = moduleScope.get(local)

    if (value !== undefined) {
      exports.set(exported, value)
    }
  }

  for (const statement of program.body) {
    if (statement.type === 'ExportAllDeclaration' && statement.exportKind !== 'type') {
      const from = analyse(importedFile(file, statement.source.value), cache)

      if (statement.exported !== null) {
        exports.set(nameOf(statement.exported), () => namespaceOf(from))
      } else {
        for (const [name, value] of from) {
          exports.set(name, value)
        }
      }
    }

    if (statement.type !== 'ExportNamedDeclaration' || statement.exportKind === 'type') {
      continue
    }

    const { declaration, source } = statement

    if (declaration?.type === 'VariableDeclaration') {
      for (const { id } of declaration.declarations) {
        if (id.type === 'Identifier') {
          exportLocal(id.name, id.name)
        }
      }
    }

    if (declaration?.type === 'FunctionDeclaration' && declaration.id !== null) {
      exportLocal(declaration.id.name, declaration.id.name)
    }

    const from = source === null ? undefined : analyse(importedFile(file, source.value), cache)

    for (const specifier of statement.specifiers) {
      const local = nameOf(specifier.local)
      const exported = nameOf(specifier.exported)

      if (from === undefined) {
        exportLocal(exported, local)
      } else {
        exports.set(exported, () => from.get(local)?.() ?? nothing)
      }
    }
  }

  return exports
}

export const statementExports = (file: string): Exports => analyse(file, new Map())
