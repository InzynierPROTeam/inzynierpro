import { globSync, readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

const root = new URL('../../../../apps/api/src/', import.meta.url)
const read = (file: string) => readFileSync(new URL(file, root), 'utf8')

const files = globSync('modules/**/*.ts', { cwd: root.pathname }).filter(
  file => !file.endsWith('.test.ts'),
)

const sources = files.map(file => ({ file, source: read(file) }))

const implementations = sources.filter(
  ({ file, source }) =>
    /\.(?:queue|service)\.ts$/.test(file) ||
    (file.includes('/infrastructure/') && /export const layer\s*=/.test(source)),
)

const registration = (file: string) => {
  const [, module] = file.split('/')
  const fileName = file.replace('modules/' + module + '/', './').replace(/\.ts$/, '.js')
  const registry = read('modules/' + module + '/layers.ts')

  const imports = [
    ...registry.matchAll(/import (?:\* as (\w+)|\{\s*(\w+)\s*\}) from '([^']+)'/g),
  ].filter(match => match[3] === fileName)

  expect(imports, file).toHaveLength(1)

  const [binding] = imports
  const name = binding?.[1] ?? binding?.[2]

  expect(
    [...registry.matchAll(/\b(\w+)\.layer\b/g)].filter(match => match[1] === name),
    file,
  ).toHaveLength(1)
}

describe('API dependency graph', () => {
  it('registers each implementation exactly once in its owning module', () => {
    for (const { file } of implementations) {
      registration(file)
    }
  })

  it('connects each module group to a process', () => {
    const roots = [read('layers.ts'), read('worker/worker.ts'), read('http.ts')].join('\n')

    for (const { file, source } of sources.filter(entry => entry.file.endsWith('/layers.ts'))) {
      const path = '~api/' + file.replace(/\.ts$/, '.js')

      const binding = [...roots.matchAll(/import \* as (\w+) from '([^']+)'/g)].find(
        match => match[2] === path,
      )?.[1]

      expect(binding, file).toBeDefined()

      for (const [, group] of source.matchAll(/export const (\w+) =/g)) {
        expect(roots, file).toContain(binding + '.' + group)
      }
    }
  })

  it('assigns a unique key to each service and implements each port once', () => {
    const keys = new Map<string, string>()
    const ports: Array<string> = []
    const adapters: Array<string> = []

    for (const { file, source } of sources) {
      for (const [, key = ''] of source.matchAll(
        /extends Context\.Service<[\s\S]*?>\(\)\(\s*'([^']+)'/g,
      )) {
        expect(keys.get(key), file + ' duplicates ' + key).toBeUndefined()
        keys.set(key, file)

        if (/\.(reader|repository|port)\.ts$/.test(file)) {
          ports.push(file.split('/')[1] + '/' + key.split('/').at(-1))
        }
      }

      if (file.includes('/infrastructure/')) {
        for (const [, tag] of source.matchAll(/Layer\.(?:effect|sync|succeed)\(\s*(\w+),/g)) {
          adapters.push(file.split('/')[1] + '/' + tag)
        }
      }
    }

    expect(ports.length).toBeGreaterThan(0)
    expect(adapters.sort()).toEqual(ports.sort())
  })
})
