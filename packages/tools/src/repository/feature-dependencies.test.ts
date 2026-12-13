import { globSync, readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

const root = new URL('../../../../', import.meta.url).pathname

const importSource = /(?:from |import\()'(~\w+\/|\.\.?\/)([^']*)'/g

const importedPath = (file: string, prefix: string, path: string) =>
  prefix.startsWith('~')
    ? `src/${path}`
    : new URL(`${prefix}${path}`, `file:///${file}`).pathname.replace(/^\/apps\/\w+\//, '')

const featureGraph = (app: string) => {
  const graph = new Map<string, Set<string>>()
  const features = `apps/${app}/src/features/`

  for (const file of globSync(`${features}**/*.{ts,tsx}`, { cwd: root })) {
    if (/\.test\.tsx?$/.test(file)) {
      continue
    }

    const [feature = ''] = file.slice(features.length).split('/')
    const imported = graph.get(feature) ?? new Set<string>()

    const source = readFileSync(`${root}${file}`, 'utf8')

    for (const [, prefix = '', path = ''] of source.matchAll(importSource)) {
      const [, target = feature] =
        /^src\/features\/(\w+)\//.exec(importedPath(file, prefix, path)) ?? []

      if (target !== feature) {
        imported.add(target)
      }
    }

    graph.set(feature, imported)
  }

  return graph
}

const findCycle = (graph: Map<string, Set<string>>) => {
  const acyclic = new Set<string>()

  const visit = (feature: string, trail: Array<string>): string | undefined => {
    if (trail.includes(feature)) {
      return [...trail.slice(trail.indexOf(feature)), feature].join(' -> ')
    }

    if (acyclic.has(feature)) {
      return undefined
    }

    for (const target of graph.get(feature) ?? []) {
      const cycle = visit(target, [...trail, feature])

      if (cycle !== undefined) {
        return cycle
      }
    }

    acyclic.add(feature)

    return undefined
  }

  for (const feature of graph.keys()) {
    const cycle = visit(feature, [])

    if (cycle !== undefined) {
      return cycle
    }
  }

  return undefined
}

const apps = globSync('apps/*/src/features', { cwd: root }).map(path => path.split('/')[1] ?? '')

describe('feature dependencies', () => {
  it.each(apps)('stay acyclic in %s', app => {
    expect(findCycle(featureGraph(app))).toBeUndefined()
  })
})
