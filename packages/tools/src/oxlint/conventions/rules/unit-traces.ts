import type { Context, ESTree, Visitor } from '@oxlint/plugins'

import type { BackendSource } from '../../backend-source.ts'
import { memberPath } from './member-path.ts'
import { serviceTraces } from './service-traces.ts'
import { effectFnSpanName, traceCheck } from './trace-check.ts'

const operationFile = /(?:Command|Query|Workflow)$/
const handlerFile = /Handler$/

const operationOf = ({ unit, layer, name }: BackendSource) => {
  if (unit.kind !== 'module' && unit.kind !== 'workflow') {
    return undefined
  }

  if (layer === 'application' && operationFile.test(name)) {
    return 'execute'
  }

  return layer === 'jobs' && handlerFile.test(name) ? 'handle' : undefined
}

const operationTraces = (context: Context, file: string, operation: string): Visitor => {
  const check = traceCheck(context, true, true)
  const span = `${file}.${operation}`

  return {
    ExportNamedDeclaration(node) {
      const { declaration } = node

      if (declaration?.type === 'FunctionDeclaration' && declaration.id?.name === operation) {
        context.report({ node, messageId: 'untraced', data: { name: operation, span } })
      }

      if (declaration?.type === 'VariableDeclaration') {
        for (const { id, init } of declaration.declarations) {
          if (id.type === 'Identifier' && id.name === operation) {
            check(node, operation, init, span)
          }
        }
      }

      for (const { exported } of node.specifiers) {
        if (exported.type === 'Identifier' && exported.name === operation) {
          context.report({ node, messageId: 'untraced', data: { name: operation, span } })
        }
      }
    },
  }
}

const spanOfPipe = (node: ESTree.Node) => {
  if (node.type !== 'CallExpression' || !memberPath(node.callee)?.endsWith('.pipe')) {
    return undefined
  }

  for (const step of node.arguments) {
    if (step.type === 'CallExpression' && memberPath(step.callee) === 'Effect.withSpan') {
      const [name] = step.arguments

      return name?.type === 'Literal' ? String(name.value) : ''
    }
  }

  return undefined
}

const adapterTraces = (context: Context, file: string): Visitor => {
  const bindings = new Map<string, ESTree.Node>()
  const libraries = new Set<string>()
  const implementations: Array<ESTree.ObjectExpression> = []

  return {
    ImportDeclaration(node) {
      if (node.source.value === 'effect' || node.source.value.startsWith('effect/')) {
        for (const specifier of node.specifiers) {
          libraries.add(specifier.local.name)
        }
      }
    },
    VariableDeclarator(node) {
      if (node.id.type === 'Identifier' && node.init) {
        bindings.set(node.id.name, node.init)
      }
    },
    CallExpression(node) {
      const [first, second] = node.arguments
      const called = memberPath(node.callee)

      const constructed =
        node.callee.type === 'MemberExpression' &&
        node.callee.property.type === 'Identifier' &&
        node.callee.property.name === 'of' &&
        node.callee.object.type === 'Identifier' &&
        !libraries.has(node.callee.object.name)

      const succeeded = called === 'Layer.succeed' && second
      const implementation = constructed ? first : succeeded

      if (implementation && implementation.type === 'ObjectExpression') {
        implementations.push(implementation)
      }
    },
    'Program:exit'() {
      for (const property of implementations.flatMap(({ properties }) => properties)) {
        if (property.type !== 'Property' || property.key.type !== 'Identifier') {
          continue
        }

        const { name } = property.key
        const span = `${file}.${name}`

        const value =
          property.value.type === 'Identifier'
            ? (bindings.get(property.value.name) ?? property.value)
            : property.value

        const actual = effectFnSpanName(value) ?? spanOfPipe(value)

        if (actual !== span) {
          const messageId = actual === undefined ? 'untraced' : 'misnamed'

          context.report({ node: property, messageId, data: { name, span } })
        }
      }
    },
  }
}

export const unitTraces = (context: Context, source: BackendSource): Visitor => {
  const { unit, layer, name, path } = source
  const inUnit = unit.kind === 'module' || unit.kind === 'workflow'
  const operation = operationOf(source)

  if (operation !== undefined) {
    return operationTraces(context, name, operation)
  }

  if (inUnit && layer === 'infrastructure') {
    return adapterTraces(context, name)
  }

  const runtimeService = unit.kind === 'area' && path.startsWith('runtime/')

  return (inUnit && layer === 'application') || runtimeService ? serviceTraces(context, true) : {}
}
