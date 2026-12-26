import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { Schema } from 'effect'
import { expect, it } from 'vitest'

const root = fileURLToPath(new URL('../../../../', import.meta.url))

const Manifest = Schema.fromJsonString(
  Schema.Struct({ scripts: Schema.optional(Schema.Record(Schema.String, Schema.String)) }),
)

const manifests = ['apps', 'packages'].flatMap(folder =>
  readdirSync(join(root, folder))
    .map(name => join(folder, name, 'package.json'))
    .filter(path => existsSync(join(root, path))),
)

const scriptsOf = (path: string) =>
  Schema.decodeSync(Manifest)(readFileSync(join(root, path), 'utf8')).scripts ?? {}

it('runs the tests of every workspace through test:unit or test:integration', () => {
  const unlisted = manifests.filter(path => {
    const scripts = scriptsOf(path)

    return (
      scripts.test !== undefined &&
      scripts['test:unit'] === undefined &&
      scripts['test:integration'] === undefined
    )
  })

  expect(unlisted).toEqual([])
})
