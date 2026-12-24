import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { Schema } from 'effect'
import { describe, expect, it } from 'vitest'

import { legacyModules } from '../oxlint/architecture-policy.ts'
import { gitFiles } from './git-files.ts'

const root = fileURLToPath(new URL('../../../../', import.meta.url))

const configurationName =
  /(?:^|\/)(?:\.oxlintrc[^/]*|oxlint\.config\.[^/]+|\.eslintrc[^/]*|eslint\.config\.[^/]+|\.eslintignore|\.oxlintignore)$/

const configurationFiles = (paths: ReadonlyArray<string>) =>
  paths.filter(path => configurationName.test(path))

const Config = Schema.fromJsonString(
  Schema.Struct({
    extends: Schema.Array(Schema.String),
    jsPlugins: Schema.Array(Schema.Json),
    rules: Schema.Record(Schema.String, Schema.Json),
    ignorePatterns: Schema.Array(Schema.String),
    overrides: Schema.Array(Schema.Json),
  }),
)

const config = Schema.decodeSync(Config)(readFileSync(`${root}.oxlintrc.json`, 'utf8'))

const tsx = 'apps/*/src/**/*.tsx'
const testData = { 'conventions/no-magic-numbers': 'off', 'conventions/no-magic-strings': 'off' }

describe('lint configuration', () => {
  it('finds a local configuration or ignore file', () => {
    const local = [
      'packages/backend/.oxlintrc.json',
      'apps/api/src/.eslintignore',
      'packages/backend/src/oxlint.config.ts',
    ]

    expect(configurationFiles([...local, 'packages/backend/package.json'])).toEqual(local)
  })

  it('is one file at the root', () => {
    expect(configurationFiles(gitFiles(root, ['--cached', '--others']))).toEqual(['.oxlintrc.json'])
  })

  it('starts from the listed presets and plugins', () => {
    const plugin = (name: string, path: string) => ({
      name,
      specifier: `./packages/tools/src/oxlint/${path}`,
    })

    expect(config.extends).toEqual(['./node_modules/@effect/tsgo/oxlint-presets/recommended.json'])

    expect(config.jsPlugins).toEqual([
      '@shadcn/lint',
      plugin('architecture', 'architecture.ts'),
      plugin('anti-slop', 'anti-slop/index.ts'),
      plugin('conventions', 'conventions/index.ts'),
      plugin('anti-slop-effect', 'anti-slop/effect/index.ts'),
    ])
  })

  it('turns off only the listed rules', () => {
    const off = Object.entries(config.rules).flatMap(([rule, level]) =>
      [level].flat()[0] === 'off' || [level].flat()[0] === 0 ? [rule] : [],
    )

    expect(off).toEqual(['effecttsgo/unstable-api-usage'])
  })

  it('ignores only the listed paths', () => {
    expect(config.ignorePatterns).toEqual([
      'apps/*/src/paraglide/**',
      '.agent/**',
      '.agents/**',
      '.claude/**',
      '.codex/**',
      '.continue/**',
      '.cursor/**',
      '.gemini/**',
      '.opencode/**',
      '.pi/**',
      '.roo/**',
      '.windsurf/**',
    ])
  })

  it('changes rules only by the listed overrides', () => {
    expect(config.overrides).toEqual([
      {
        files: ['apps/*/src/**/*.{ts,tsx}', 'packages/ui/src/**/*.{ts,tsx}'],
        rules: { 'shadcn/no-unknown-classes': 'error', 'shadcn/no-raw-colors': 'warn' },
      },
      {
        files: ['apps/*/src/**/*.{ts,tsx}'],
        rules: { 'import/namespace': ['warn', { allowComputed: true }] },
      },
      {
        files: ['apps/**/*.ts', 'apps/**/*.tsx'],
        rules: { 'import/no-cycle': ['error', { ignoreTypes: true }] },
      },
      {
        files: [tsx],
        rules: {
          'unicorn/filename-case': [
            'error',
            {
              case: 'pascalCase',
              ignore: ['^[A-Z][A-Za-z0-9]*(\\.[a-z]+)*\\.tsx$', '^router\\.tsx$'],
            },
          ],
        },
      },
      {
        files: ['**/use[A-Z]*.ts', '**/use[A-Z]*.tsx'],
        rules: {
          'unicorn/filename-case': [
            'error',
            { case: 'camelCase', ignore: ['^use[A-Z][A-Za-z0-9]*(\\.[a-z]+)*\\.tsx?$'] },
          ],
        },
      },
      { files: ['apps/*/src/routes/**'], rules: { 'unicorn/filename-case': 'off' } },
      { files: ['packages/tools/**/*.ts'], rules: { 'no-restricted-imports': 'off' } },
      {
        files: ['**/*.test.{ts,tsx}', '**/*.spec.ts'],
        rules: { 'conventions/no-magic-strings': 'off' },
      },
      {
        files: [
          '**/test/**',
          '**/testing/**',
          'apps/e2e/**',
          'packages/backend/src/database/migrations/**',
          'packages/backend/src/seed/**',
        ],
        rules: testData,
      },
      { files: ['packages/tools/**/*.ts'], rules: { 'conventions/no-magic-strings': 'off' } },
      {
        files: ['packages/tools/src/oxlint/**/*.test.ts'],
        rules: { 'conventions/no-uuid-v4': 'off' },
      },
      {
        files: ['apps/*/src/**', 'packages/*/src/**'],
        excludeFiles: ['packages/tools/src/**'],
        rules: { 'no-console': 'error' },
      },
      {
        files: ['apps/*/src/routeTree.gen.ts'],
        rules: {
          'import/no-cycle': 'off',
          'architecture/workspace-imports': 'off',
          'unicorn/filename-case': 'off',
        },
      },
      {
        files: [
          'packages/backend/src/**',
          'packages/backend/scripts/**',
          'apps/api/src/**',
          'apps/worker/src/**',
        ],
        rules: {
          'unicorn/filename-case': [
            'error',
            {
              case: 'pascalCase',
              ignore: [
                '^[A-Z][A-Za-z0-9]*(\\.integration)?(\\.test)?\\.ts$',
                '^(main|server|worker|status|env|migrate|layers|public|responses|http|database|telemetry)(\\.integration)?(\\.test)?\\.ts$',
              ],
            },
          ],
        },
      },
      {
        files: ['packages/backend/src/database/tables/**'],
        rules: { 'unicorn/filename-case': ['error', { case: 'kebabCase' }] },
      },
      {
        files: ['packages/backend/src/database/migrations/**'],
        rules: { 'unicorn/filename-case': 'off' },
      },
    ])
  })
})

describe('modules the backend rules skip', () => {
  it('are only the listed ones', () => {
    expect(legacyModules).toEqual([
      'content-catalogue',
      'exam-calendar',
      'identity',
      'learning-content',
      'learning-xp',
      'material-updates',
      'oral-study',
      'path-reset',
      'preparation',
      'profiles',
      'qualification-paths',
      'qualification-process',
      'rankings',
      'source-editorial',
      'streak',
      'submission-processing',
      'submissions',
      'work-drafts',
      'work-items',
    ])
  })
})
