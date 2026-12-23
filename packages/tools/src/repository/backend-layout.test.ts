import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

import {
  backendModuleDependencies,
  backendRoots,
  crossOwnerReads,
  crossOwnerWrites,
  legacyModules,
  workflowDependencies,
} from '../oxlint/architecture-policy.ts'
import { classifyBackendPath } from '../oxlint/backend-source.ts'
import { backendFileRole } from '../oxlint/source-role-policy.ts'

const root = new URL('../../../../', import.meta.url)
const moduleFolder = 'packages/backend/src/modules'
const writeModel = /\/infrastructure\/persistence\/(?:Sql\w*Repository|\w*Statements)\.ts$/
const readModel = /\/infrastructure\/persistence\/(?:Sql\w*Reader|\w*Statements)\.ts$/

const exists = (path: string) => existsSync(new URL(path, root))

const sourceFiles = (folder: string) => {
  if (!exists(folder)) {
    return []
  }

  const listed = execFileSync(
    'git',
    ['ls-files', '--cached', '--others', '--exclude-standard', '--', `${folder}/src`],
    { cwd: root, encoding: 'utf8' },
  )

  return listed.split('\n').filter(path => path !== '' && exists(path))
}

const withoutRole = (backendRoot: string, paths: ReadonlyArray<string>) =>
  paths.filter(path => {
    const source = path.slice(`${backendRoot}/src/`.length)

    return !classifyBackendPath(source).legacy && !backendFileRole(backendRoot, source).accepted
  })

describe('backend layout', () => {
  it('reports a file of any type that has no role', () => {
    const [legacy = ''] = legacyModules

    expect(
      withoutRole('packages/backend', [
        'packages/backend/src/modules/gamification/domain/Streak.ts',
        'packages/backend/src/seed/assets/excerpt.pdf',
        `packages/backend/src/modules/${legacy}/domain/old.model.ts`,
        'packages/backend/src/modules/gamification/domain/streaks.json',
        'packages/backend/src/modules/gamification/infrastructure/persistence/Streak.sql',
        'packages/backend/src/styles.css',
        'packages/backend/src/runtime/email/Font.woff2',
      ]),
    ).toEqual([
      'packages/backend/src/modules/gamification/domain/streaks.json',
      'packages/backend/src/modules/gamification/infrastructure/persistence/Streak.sql',
      'packages/backend/src/styles.css',
      'packages/backend/src/runtime/email/Font.woff2',
    ])
  })

  it.each(backendRoots)('gives every file in %s a role', backendRoot => {
    const files = sourceFiles(backendRoot)

    expect(files).not.toEqual([])
    expect(withoutRole(backendRoot, files)).toEqual([])
  })

  it('lists only legacy modules that still exist', () => {
    expect(legacyModules.filter(name => !exists(`${moduleFolder}/${name}`))).toEqual([])
  })

  it('names every table file after its owner', () => {
    const owners = [
      ...Object.keys(backendModuleDependencies),
      ...Object.keys(workflowDependencies),
      ...legacyModules,
      'storage',
    ]

    const tables = 'packages/backend/src/database/tables/'

    expect(
      sourceFiles('packages/backend')
        .filter(path => path.startsWith(tables) && !path.endsWith('.test.ts'))
        .filter(path => !owners.includes(path.slice(tables.length, -'.ts'.length))),
    ).toEqual([])
  })

  it('lists cross-owner reads only for existing read models, each with a reason', () => {
    expect(
      crossOwnerReads.filter(
        ({ reader, reason }) =>
          !readModel.test(reader) || !exists(`packages/backend/src/${reader}`) || reason === '',
      ),
    ).toEqual([])
  })

  it('lists cross-owner writes only for existing writers, each with a reason', () => {
    expect(
      crossOwnerWrites.filter(
        ({ writer, reason }) =>
          !writeModel.test(writer) || !exists(`packages/backend/src/${writer}`) || reason === '',
      ),
    ).toEqual([])
  })
})
