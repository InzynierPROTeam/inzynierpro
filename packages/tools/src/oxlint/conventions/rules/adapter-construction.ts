import type { ESTree } from '@oxlint/plugins'

import { memberPath } from './member-path.ts'

const layerImplementations = new Set(['Layer.effect', 'Layer.sync', 'Layer.succeed'])
const contextEntries = new Set(['Context.make', 'Context.add'])

const producers: ReadonlyMap<string, number> = new Map([
  ['Effect.gen', 0],
  ['Effect.sync', 0],
  ['Effect.succeed', 0],
  ['Effect.fnUntraced', 0],
  ['Effect.map', 1],
  ['Effect.flatMap', 1],
  ['Effect.andThen', 1],
])

type Declarations = {
  readonly bindings: ReadonlyMap<string, ESTree.Node>
  readonly returns: ReadonlyMap<ESTree.Node, ReadonlyArray<ESTree.Node>>
}

export const constructsWith = (
  node: ESTree.Node,
  tag: string,
  declarations: Declarations,
  seen = new Set<ESTree.Node>(),
): boolean => {
  if (seen.has(node)) {
    return false
  }

  seen.add(node)

  const next = (value: ESTree.Node | null | undefined) =>
    value !== null && value !== undefined && constructsWith(value, tag, declarations, seen)

  switch (node.type) {
    case 'Identifier':
      return next(declarations.bindings.get(node.name))
    case 'YieldExpression':
      return next(node.argument)
    case 'ArrowFunctionExpression':
    case 'FunctionExpression':
    case 'FunctionDeclaration': {
      if (node.body !== null && node.body.type !== 'BlockStatement') {
        return next(node.body)
      }

      const returned = declarations.returns.get(node) ?? []

      return returned.length > 0 && returned.every(next)
    }

    case 'CallExpression': {
      const { callee } = node

      if (
        callee.type === 'MemberExpression' &&
        callee.property.type === 'Identifier' &&
        callee.property.name === 'pipe'
      ) {
        return next(callee.object)
      }

      const called = memberPath(callee) ?? ''

      if (called === `${tag}.of`) {
        return true
      }

      const position = producers.get(called)

      return position !== undefined && next(node.arguments[position])
    }

    default:
      return false
  }
}

export const implementationOf = (node: ESTree.CallExpression) => {
  const { callee } = node

  const curried =
    callee.type === 'CallExpression' && layerImplementations.has(memberPath(callee.callee) ?? '')

  const called = memberPath(callee) ?? ''
  const direct = layerImplementations.has(called) || contextEntries.has(called)

  if (!curried && !direct) {
    return undefined
  }

  const [value, tag] = curried
    ? [node.arguments[0], callee.arguments[0]]
    : node.arguments.toReversed()

  return tag?.type === 'Identifier' && value ? { tag: tag.name, value } : undefined
}

export const enclosingFunction = (node: ESTree.Node) => {
  let owner: ESTree.Node | null = node.parent

  while (
    owner &&
    owner.type !== 'FunctionDeclaration' &&
    owner.type !== 'FunctionExpression' &&
    owner.type !== 'ArrowFunctionExpression'
  ) {
    owner = owner.parent
  }

  return owner
}
