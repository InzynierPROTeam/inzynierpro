import { describe, expect, test } from 'vitest'

import {
  apiModuleDependencies,
  applicationDependencies,
  backendModuleDependencies,
  legacyModules,
  packageDependencies,
  workflowDependencies,
} from './architecture-policy.ts'

type Graph = Readonly<Record<string, ReadonlyArray<string>>>

const findCycle = (graph: Graph) => {
  const done = new Set<string>()

  const visit = (node: string, path: ReadonlyArray<string>): ReadonlyArray<string> | undefined => {
    if (path.includes(node)) {
      return [...path.slice(path.indexOf(node)), node]
    }

    if (done.has(node)) {
      return undefined
    }

    for (const next of graph[node] ?? []) {
      const cycle = visit(next, [...path, node])

      if (cycle !== undefined) {
        return cycle
      }
    }

    done.add(node)

    return undefined
  }

  for (const node of Object.keys(graph)) {
    const cycle = visit(node, [])

    if (cycle !== undefined) {
      return cycle
    }
  }

  return undefined
}

const undeclaredTargets = (graph: Graph, nodes: ReadonlyArray<string>) =>
  Object.values(graph)
    .flat()
    .filter(target => !nodes.includes(target))

describe('findCycle', () => {
  test('reports a cycle through several nodes', () => {
    expect(findCycle({ a: ['b'], b: ['c'], c: ['a'] })).toEqual(['a', 'b', 'c', 'a'])
  })

  test('accepts a shared dependency reached by two paths', () => {
    expect(findCycle({ a: ['b', 'c'], b: ['c'], c: [] })).toBeUndefined()
  })
})

describe('workspace packages', () => {
  test('depend on each other without cycles', () => {
    expect(findCycle(packageDependencies)).toBeUndefined()
  })

  test('depend only on declared packages', () => {
    const packages = Object.keys(packageDependencies)

    expect(undeclaredTargets(packageDependencies, packages)).toEqual([])
    expect(undeclaredTargets(applicationDependencies, packages)).toEqual([])
  })
})

describe('API modules', () => {
  test('depend on each other without cycles', () => {
    expect(findCycle(apiModuleDependencies)).toBeUndefined()
  })

  test('depend only on modules not rewritten yet or rewritten ones', () => {
    const rewritten = Object.keys(backendModuleDependencies).filter(
      name => !legacyModules.includes(name),
    )

    const declared = [...Object.keys(apiModuleDependencies), ...rewritten]

    expect(undeclaredTargets(apiModuleDependencies, declared)).toEqual([])
  })

  test('declare the dependencies of every module not rewritten yet', () => {
    const declared = Object.keys(apiModuleDependencies)

    expect(legacyModules.filter(name => !declared.includes(name))).toEqual([])
  })
})

describe('backend modules and workflows', () => {
  const modules = Object.keys(backendModuleDependencies)

  test('depend on each other without cycles', () => {
    expect(findCycle(backendModuleDependencies)).toBeUndefined()
  })

  test('depend only on modules, never on workflows', () => {
    const declared = [...modules, ...legacyModules]

    expect(undeclaredTargets(backendModuleDependencies, declared)).toEqual([])
    expect(undeclaredTargets(workflowDependencies, declared)).toEqual([])
  })
})
