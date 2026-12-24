import { parseSync } from 'oxc-parser'

import { testFilePattern } from '../oxlint/architecture-policy.ts'
import { gitFiles } from './git-files.ts'

const directive =
  /(?:oxlint|eslint)-disable|@ts-(?:nocheck|ignore|expect-error)|@effect-diagnostics/

const testOnlyDirective = /^@ts-expect-error/
const testFile = new RegExp(testFilePattern)
const sourceFile = /\.[cm]?[jt]sx?$/
const unlinted = /^\.(?:agents?|claude|codex|continue|cursor|gemini|opencode|pi|roo|windsurf)\//

const sourceRoots = [
  ':(glob)apps/*/src/**',
  ':(glob)apps/*/scripts/**',
  ':(glob)packages/*/src/**',
  ':(glob)packages/*/scripts/**',
  'scripts',
  'infra',
]

const generated = /^apps\/[^/]+\/src\/paraglide\//

export const disabledChecks = (path: string, source: string) =>
  directive.test(source)
    ? parseSync(path, source).comments.flatMap(comment => {
        const text = comment.value.replace(/^\s*(?:\*|\/)? ?/gm, '').trim()

        const allowed = testFile.test(path) && testOnlyDirective.test(text)

        return directive.test(text) && !allowed ? [`${path}: ${text.split(' --')[0]}`] : []
      })
    : []

export const lintedFiles = (root: string) =>
  gitFiles(root, ['--cached', '--others']).filter(
    path => sourceFile.test(path) && !unlinted.test(path),
  )

export const ignoredSources = (root: string) =>
  ['--others', '--cached']
    .flatMap(kind => gitFiles(root, [kind, '--ignored', '--', ...sourceRoots]))
    .filter(path => sourceFile.test(path) && !generated.test(path))
