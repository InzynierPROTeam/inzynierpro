import { existsSync, readFileSync } from 'node:fs'
import { matchesGlob } from 'node:path'

import { Predicate, Schema } from 'effect'
import { describe, expect, it } from 'vitest'

const root = new URL('../../../../', import.meta.url)
const read = (path: string) => readFileSync(new URL(path, root), 'utf8')

const ruleName =
  /^(?:conventions|anti-slop|anti-slop-effect|architecture|effecttsgo|typescript|eslint|import|oxc|unicorn)\/[a-z0-9-]+$/

const testName = /^test\/(.+\.test\.ts)$/

const Levels = Schema.Record(
  Schema.String,
  Schema.Union([Schema.String, Schema.Array(Schema.Json)]),
)

const Config = Schema.fromJsonString(
  Schema.Struct({
    rules: Schema.optionalKey(Levels),
    overrides: Schema.optionalKey(
      Schema.Array(
        Schema.Struct({
          files: Schema.Array(Schema.String),
          excludeFiles: Schema.optionalKey(Schema.Array(Schema.String)),
          rules: Schema.optionalKey(Levels),
        }),
      ),
    ),
  }),
)

const [preset, project] = [
  'node_modules/@effect/tsgo/oxlint-presets/recommended.json',
  '.oxlintrc.json',
].map(path => Schema.decodeSync(Config)(read(path)))

const backendFiles = [
  'application/SampleCommand.ts',
  'infrastructure/persistence/SqlSample.ts',
  'application/SampleCommand.test.ts',
].map(file => `packages/backend/src/modules/sample/${file}`)

const matches = (file: string, globs: ReadonlyArray<string>) =>
  globs.some(glob => matchesGlob(file, glob))

const levelsFor = (file: string): typeof Levels.Type =>
  Object.assign(
    {},
    preset?.rules,
    project?.rules,
    ...(project?.overrides ?? [])
      .filter(
        ({ files, excludeFiles }) => matches(file, files) && !matches(file, excludeFiles ?? []),
      )
      .map(override => override.rules),
  )

const effective = backendFiles.map(levelsFor)

const failsLint = (rule: string) =>
  effective.some(rules => {
    const value = rules[rule.replace(/^eslint\//, '')] ?? rules[rule]

    if (value === undefined) {
      return false
    }

    const level = Predicate.isString(value) ? value : value[0]

    return level === 'error' || level === 'warn'
  })

const named = [...read('docs/backend-checks.md').matchAll(/`([^`\n]+)`/g)].map(
  ([, name = '']) => name,
)

describe('backend checks table', () => {
  it('names only rules that fail lint on backend code', () => {
    const rules = named.filter(name => ruleName.test(name))

    expect(rules).not.toEqual([])
    expect(rules.filter(rule => !failsLint(rule))).toEqual([])
  })

  it('names only repository checks that exist', () => {
    const files = named.flatMap(name => testName.exec(name)?.[1] ?? [])

    expect(files).not.toEqual([])
    expect(files.filter(file => !existsSync(new URL(`packages/tools/src/${file}`, root)))).toEqual(
      [],
    )
  })

  it('runs lint with warnings as failures', () => {
    expect(read('package.json')).toContain(
      '"lint": "effect-tsgo oxlint --type-aware --deny-warnings"',
    )
  })
})
