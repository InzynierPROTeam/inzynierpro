import { existsSync, readFileSync } from 'node:fs'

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
      Schema.Array(Schema.Struct({ rules: Schema.optionalKey(Levels) })),
    ),
  }),
)

const configured = ['node_modules/@effect/tsgo/oxlint-presets/recommended.json', '.oxlintrc.json']
  .map(path => Schema.decodeSync(Config)(read(path)))
  .flatMap(config => [config.rules, ...(config.overrides ?? []).map(override => override.rules)])

const failsLint = (rule: string) => {
  const key = rule.replace(/^eslint\//, '')

  return configured.some(rules => {
    const value = rules?.[key] ?? rules?.[rule]

    if (value === undefined) {
      return false
    }

    const level = Predicate.isString(value) ? value : value[0]

    return level === 'error' || level === 'warn'
  })
}

const named = [...read('docs/backend-checks.md').matchAll(/`([^`\n]+)`/g)].map(
  ([, name = '']) => name,
)

describe('backend checks table', () => {
  it('names only rules that fail lint', () => {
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
