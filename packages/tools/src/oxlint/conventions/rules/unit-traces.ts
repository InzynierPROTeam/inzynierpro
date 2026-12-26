import type { Context, ESTree, Visitor } from '@oxlint/plugins'

import { spanModule, type BackendSource } from '../../backend-source.ts'
import { constructsWith, enclosingFunction, implementationOf } from './adapter-construction.ts'
import { memberPath } from './member-path.ts'
import { serviceTraces } from './service-traces.ts'
import { effectFnSpanName, traceCheck } from './trace-check.ts'

const operationFile = /(?:Command|Query|Workflow)$/
const handlerFile = /Handler$/
const deciderFile = /Decider$/

const operationOf = ({ unit, layer, name }: BackendSource) => {
  if (unit.kind !== 'module' && unit.kind !== 'workflow') {
    return undefined
  }

  if (layer === 'application' && operationFile.test(name)) {
    return 'execute'
  }

  if (layer === 'domain' && deciderFile.test(name)) {
    return 'decide'
  }

  return layer === 'jobs' && handlerFile.test(name) ? 'handle' : undefined
}

const operationTraces = (context: Context, owner: string, operation: string): Visitor => {
  const check = traceCheck(context, true, true)
  const span = `${owner}.${operation}`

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

const exportTraces = (context: Context, owner: string, operation?: string): Visitor => ({
  Program(node) {
    const bindings = new Map<string, ESTree.Node>()
    const exported: Array<{ node: ESTree.Node; local: string; name: string }> = []

    for (const statement of node.body) {
      const exporting = statement.type === 'ExportNamedDeclaration'
      const declaration = exporting ? statement.declaration : statement

      if (declaration?.type === 'VariableDeclaration') {
        for (const { id, init } of declaration.declarations) {
          if (id.type === 'Identifier' && init) {
            bindings.set(id.name, init)

            if (exporting) {
              exported.push({ node: statement, local: id.name, name: id.name })
            }
          }
        }
      }

      if (statement.type === 'ExportNamedDeclaration' && statement.source === null) {
        for (const { local, exported: alias } of statement.specifiers) {
          if (local.type === 'Identifier' && alias.type === 'Identifier') {
            exported.push({ node: statement, local: local.name, name: alias.name })
          }
        }
      }
    }

    for (const { node: at, local, name } of exported) {
      const actual = effectFnSpanName(bindings.get(local))
      const span = `${owner}.${name}`

      if (name !== operation && actual !== undefined && actual !== span) {
        context.report({ node: at, messageId: 'misnamed', data: { name, span } })
      }
    }
  },
})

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

const adapterTraces = (context: Context, owner: string): Visitor => {
  const bindings = new Map<string, ESTree.Node>()
  const libraries = new Set<string>()
  const imported = new Set<string>()
  const returns = new Map<ESTree.Node, Array<ESTree.Node>>()
  const services: Array<{ tag: string; value: ESTree.Node }> = []
  const implementations: Array<ESTree.ObjectExpression> = []

  return {
    ImportDeclaration(node) {
      const library = node.source.value === 'effect' || node.source.value.startsWith('effect/')

      for (const specifier of node.specifiers) {
        imported.add(specifier.local.name)

        if (library) {
          libraries.add(specifier.local.name)
        }
      }
    },
    FunctionDeclaration(node) {
      if (node.id) {
        bindings.set(node.id.name, node)
      }
    },
    ReturnStatement(node) {
      const owner = enclosingFunction(node)

      if (owner && node.argument) {
        returns.set(owner, [...(returns.get(owner) ?? []), node.argument])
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
      } else if (constructed) {
        context.report({ node, messageId: 'literal' })
      }

      const service = implementationOf(node)

      if (service !== undefined) {
        services.push(service)
      }
    },
    'Program:exit'() {
      for (const { tag, value } of services) {
        if (imported.has(tag) && !constructsWith(value, tag, { bindings, returns })) {
          context.report({ node: value, messageId: 'construction', data: { tag } })
        }
      }

      for (const property of implementations.flatMap(({ properties }) => properties)) {
        if (
          property.type !== 'Property' ||
          property.computed ||
          property.key.type !== 'Identifier'
        ) {
          context.report({ node: property, messageId: 'literal' })

          continue
        }

        const { name } = property.key
        const span = `${owner}.${name}`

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
  const module = spanModule(source)
  const owner = `${module}.${name}`

  if (operation !== undefined) {
    const traces = operationTraces(context, owner, operation)

    return layer === 'domain' ? { ...traces, ...exportTraces(context, owner, operation) } : traces
  }

  if (inUnit && layer === 'infrastructure') {
    return adapterTraces(context, owner)
  }

  if (inUnit && layer === 'domain') {
    return exportTraces(context, owner)
  }

  if (inUnit && layer === 'application') {
    return { ...serviceTraces(context, module), ...exportTraces(context, owner) }
  }

  const runtimeService = unit.kind === 'area' && path.startsWith('runtime/')

  return runtimeService ? serviceTraces(context, module) : {}
}
