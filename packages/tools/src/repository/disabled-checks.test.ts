import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { afterAll, describe, expect, it } from 'vitest'

import { disabledChecks, ignoredSources, lintedFiles } from './disabled-checks.ts'

const root = fileURLToPath(new URL('../../../../', import.meta.url))
const command = 'packages/backend/src/modules/sample/application/SampleCommand.ts'

const allowed = [
  'apps/admin/src/components/Icon.tsx: oxlint-disable shadcn/no-raw-colors',
  'apps/admin/src/routeTree.gen.ts: eslint-disable',
  'apps/admin/src/routeTree.gen.ts: @ts-nocheck',
  'apps/platform/src/components/Icon.tsx: oxlint-disable shadcn/no-raw-colors',
  'apps/platform/src/features/sources/lib/PdfViewer.tsx: oxlint-disable-next-line import/default',
  'apps/platform/src/routeTree.gen.ts: eslint-disable',
  'apps/platform/src/routeTree.gen.ts: @ts-nocheck',
  'packages/ui/src/test/setup.ts: oxlint-disable-next-line typescript/no-deprecated',
  'packages/ui/src/test/setup.ts: oxlint-disable-next-line typescript/no-deprecated',
]

describe('disabling comments', () => {
  it.each([
    '// oxlint-disable\nconst a = 1',
    '// oxlint-disable-next-line\nconst a = 1',
    'const a = 1 // oxlint-disable-line conventions/comment-policy',
    '/* eslint-disable */\nconst a = 1',
    '// @ts-nocheck\nconst a = 1',
    '/// @ts-nocheck\nconst a = 1',
    '// @ts-ignore\nconst a: string = 1',
    '// @ts-expect-error\nconst a: string = 1',
    '// @effect-diagnostics floatingEffect:off\nconst a = 1',
  ])('reports %s', source => {
    expect(disabledChecks(command, source)).toHaveLength(1)
  })

  it('accepts the words outside comments and a type test that expects an error', () => {
    const probe = "const code = '// oxlint-disable'"
    const expected = '// @ts-expect-error\nconst a: string = 1'

    expect(disabledChecks(command, probe)).toEqual([])
    expect(disabledChecks(command.replace('.ts', '.test.ts'), expected)).toEqual([])
  })

  it('appear only where listed', () => {
    const found = lintedFiles(root).flatMap(path =>
      disabledChecks(path, readFileSync(join(root, path), 'utf8')),
    )

    expect(found.toSorted()).toEqual(allowed.toSorted())
  })
})

describe('sources hidden by ignore files', () => {
  const scratch = mkdtempSync(join(tmpdir(), 'inzpro-ignored-'))

  const hidden = [
    ...['build', 'out', 'dist', 'logs', 'coverage'].map(
      folder => `packages/backend/src/modules/sample/${folder}/Sample.ts`,
    ),
    'packages/backend/scripts/build/Sample.ts',
    'apps/api/scripts/dist/Sample.ts',
  ]

  afterAll(() => {
    rmSync(scratch, { recursive: true, force: true })
  })

  it('are reported, staged or not', () => {
    const [staged = ''] = hidden

    execFileSync('git', ['init', '--quiet'], { cwd: scratch })
    writeFileSync(join(scratch, '.gitignore'), 'build\nout/\ndist/\nlogs/\ncoverage/\n')

    for (const path of hidden) {
      mkdirSync(dirname(join(scratch, path)), { recursive: true })
      writeFileSync(join(scratch, path), '')
    }

    execFileSync('git', ['add', '--force', staged], { cwd: scratch })

    expect(ignoredSources(scratch).toSorted()).toEqual(hidden.toSorted())
  })

  it('do not exist', () => {
    expect(ignoredSources(root)).toEqual([])
  })
})
