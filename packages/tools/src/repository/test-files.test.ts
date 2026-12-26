import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

import { backendRoots, testFilePattern } from '../oxlint/architecture-policy.ts'
import { testFileProblems } from './test-files.ts'

const root = new URL('../../../../', import.meta.url)
const testFile = new RegExp(testFilePattern)

const repositorySources = () => {
  const listed = execFileSync(
    'git',
    [
      'ls-files',
      '--cached',
      '--others',
      '--exclude-standard',
      '--',
      ...backendRoots.map(backendRoot => `${backendRoot}/src`),
    ],
    { cwd: root, encoding: 'utf8' },
  )

  return new Map(
    listed
      .split('\n')
      .filter(path => path.endsWith('.ts') && existsSync(new URL(path, root)))
      .map(path => [path, readFileSync(new URL(path, root), 'utf8')]),
  )
}

const module = 'packages/backend/src/modules/gamification'
const logic = 'export const double = (value: number) => value * 2'

const problemsOf = (sources: Record<string, string>) =>
  testFileProblems(new Map(Object.entries(sources)))

describe('test files', () => {
  it('gives every file with logic its tests', () => {
    const sources = repositorySources()

    expect([...sources.keys()].filter(path => testFile.test(path))).not.toEqual([])
    expect(testFileProblems(sources)).toEqual([])
  })

  it('requires a test beside a file with logic, and none beside declarations', () => {
    expect(
      problemsOf({
        [`${module}/domain/Streak.ts`]: logic,
        [`${module}/domain/Badge.ts`]: "export const badges = ['first-answer'] as const",
        [`${module}/application/ports/StreakReader.ts`]:
          'export type StreakReader = { find: (userId: string) => number }',
        [`${module}/application/StreakQuery.ts`]: logic,
        [`${module}/application/StreakQuery.test.ts`]: '',
      }),
    ).toEqual([`${module}/domain/Streak.ts has logic and needs Streak.test.ts`])
  })

  it('asks for the kind of test each role calls for', () => {
    expect(
      problemsOf({
        [`${module}/domain/Streak.ts`]: logic,
        [`${module}/domain/Streak.integration.test.ts`]: '',
        [`${module}/infrastructure/persistence/SqlStreakReader.ts`]: logic,
        [`${module}/infrastructure/persistence/SqlStreakReader.test.ts`]: '',
        [`${module}/http/StreakHandlers.ts`]: logic,
        [`${module}/http/StreakHandlers.test.ts`]: '',
        [`${module}/jobs/StreakHandler.ts`]: logic,
        [`${module}/jobs/StreakHandler.integration.test.ts`]: '',
      }),
    ).toEqual([
      `${module}/domain/Streak.ts has logic and needs Streak.test.ts`,
      `${module}/infrastructure/persistence/SqlStreakReader.ts has logic and needs SqlStreakReader.integration.test.ts`,
      `${module}/http/StreakHandlers.ts has logic and needs StreakHandlers.integration.test.ts`,
    ])
  })

  it('covers statements through the adapter that runs them', () => {
    const persistence = `${module}/infrastructure/persistence`

    expect(
      problemsOf({
        [`${persistence}/StreakRowStatements.ts`]: logic,
        [`${persistence}/BadgeStatements.ts`]: logic,
        [`${persistence}/SqlStreakRepository.ts`]:
          "import { find } from './StreakStatements.js'; export const make = () => find",
        [`${persistence}/StreakStatements.ts`]:
          "import { rows } from './StreakRowStatements.js'; export const find = () => rows",
        [`${persistence}/SqlStreakRepository.integration.test.ts`]: '',
      }),
    ).toEqual([`${persistence}/BadgeStatements.ts is run by no adapter with an integration test`])
  })

  it('covers statements from the adapters of any area folder of persistence', () => {
    const persistence = `${module}/infrastructure/persistence`
    const elsewhere = 'packages/backend/src/modules/notifications/infrastructure/persistence'

    expect(
      problemsOf({
        [`${persistence}/SharedStatements.ts`]: logic,
        [`${persistence}/streak/StreakStatements.ts`]: logic,
        [`${persistence}/badge/BadgeStatements.ts`]: logic,
        [`${persistence}/streak/SqlStreakRepository.ts`]:
          "import { rows } from '../SharedStatements.js'; import { find } from './StreakStatements.js'; export const make = () => [rows, find]",
        [`${persistence}/streak/SqlStreakRepository.integration.test.ts`]: '',
        [`${elsewhere}/SqlNoticeReader.ts`]:
          "import { find } from '../../../gamification/infrastructure/persistence/badge/BadgeStatements.js'; export const make = () => find",
        [`${elsewhere}/SqlNoticeReader.integration.test.ts`]: '',
      }),
    ).toEqual([
      `${persistence}/badge/BadgeStatements.ts is run by no adapter with an integration test`,
    ])
  })

  it('asks the same of a file in an area folder', () => {
    const persistence = `${module}/infrastructure/persistence/streak`

    expect(
      problemsOf({
        [`${module}/domain/streak/Streak.ts`]: logic,
        [`${module}/domain/streak/Streak.integration.test.ts`]: '',
        [`${persistence}/SqlStreakReader.ts`]: logic,
        [`${persistence}/SqlStreakReader.test.ts`]: '',
      }),
    ).toEqual([
      `${module}/domain/streak/Streak.ts has logic and needs Streak.test.ts`,
      `${persistence}/SqlStreakReader.ts has logic and needs SqlStreakReader.integration.test.ts`,
    ])
  })

  it('covers the parts of a handler group through the group that composes them', () => {
    const http = `${module}/http`

    expect(
      problemsOf({
        [`${http}/StreakHandlers.ts`]:
          "import * as Today from './TodayHandlers.js'; export const layer = () => Today",
        [`${http}/TodayHandlers.ts`]:
          "import { key } from './StreakRequestMapper.js'; export const handlers = () => key",
        [`${http}/StreakRequestMapper.ts`]: logic,
        [`${http}/BadgeHandlers.ts`]: logic,
        [`${http}/StreakHandlers.integration.test.ts`]: '',
      }),
    ).toEqual([`${http}/BadgeHandlers.ts has logic and needs BadgeHandlers.integration.test.ts`])
  })

  it('asks a mapper and handler errors of a group that is not split for their own tests', () => {
    const http = `${module}/http`

    expect(
      problemsOf({
        [`${http}/StreakHandlers.ts`]:
          "import { key } from './StreakRequestMapper.js'; import { missing } from './StreakHandlerErrors.js'; export const layer = () => [key, missing]",
        [`${http}/StreakRequestMapper.ts`]: logic,
        [`${http}/StreakHandlerErrors.ts`]: logic,
        [`${http}/StreakHandlers.integration.test.ts`]: '',
      }),
    ).toEqual([
      `${http}/StreakRequestMapper.ts has logic and needs StreakRequestMapper.test.ts`,
      `${http}/StreakHandlerErrors.ts has logic and needs StreakHandlerErrors.test.ts`,
    ])
  })

  it('exempts composition only while it does not branch, and leaves support code out', () => {
    expect(
      problemsOf({
        [`${module}/layers.ts`]: logic,
        [`${module}/public.ts`]: 'export const pick = (on: boolean) => (on ? 1 : 2)',
        'apps/worker/src/worker.ts': logic,
        'packages/backend/src/database/migrations/0001_foundation.ts': logic,
        'packages/backend/src/seed/Admin.ts': logic,
        [`${module}/testing/Fixtures.ts`]: logic,
        'packages/backend/src/testing/Clock.ts': logic,
      }),
    ).toEqual([`${module}/public.ts only composes, so it must not branch`])
  })

  it('accepts no double of a port under another name', () => {
    const doubles = [
      `${module}/testing/FakeXpRepository.ts`,
      `${module}/testing/MemoryXpStore.ts`,
      `${module}/testing/XpReader.ts`,
      `${module}/testing/StubClient.ts`,
      `${module}/testing/SpyMailer.ts`,
      `${module}/testing/XpStoreFake.ts`,
      `${module}/testing/MailerStub.ts`,
      `${module}/testing/MailerDouble.ts`,
    ]

    expect(problemsOf(Object.fromEntries(doubles.map(path => [path, logic])))).toEqual(
      doubles.map(
        path => `${path} is a double of a port, so name it InMemory<Port> and give it a contract`,
      ),
    )
  })

  it('runs one contract against every in-memory port and its SQL adapter', () => {
    const double = `${module}/testing/InMemoryStreakRepository.ts`
    const contract = `${module}/testing/StreakRepositoryContract.ts`
    const onDouble = `${module}/testing/InMemoryStreakRepository.test.ts`
    const onSql = `${module}/infrastructure/persistence/SqlStreakRepository.integration.test.ts`

    const runs =
      "import { contract } from '~backend/modules/gamification/testing/StreakRepositoryContract.js'"

    const missing = [
      `${double} must pass StreakRepositoryContract.ts in InMemoryStreakRepository.test.ts`,
      `${double} must share StreakRepositoryContract.ts with SqlStreakRepository.integration.test.ts`,
    ]

    expect(problemsOf({ [double]: logic })).toEqual(missing)
    expect(problemsOf({ [double]: logic, [contract]: logic, [onDouble]: '', [onSql]: '' })).toEqual(
      missing,
    )
    expect(
      problemsOf({ [double]: logic, [contract]: logic, [onDouble]: runs, [onSql]: runs }),
    ).toEqual([])

    const inArea = `${module}/infrastructure/persistence/streak/SqlStreakRepository.integration.test.ts`

    expect(
      problemsOf({ [double]: logic, [contract]: logic, [onDouble]: runs, [inArea]: runs }),
    ).toEqual([])
    expect(
      problemsOf({ [double]: logic, [contract]: logic, [onDouble]: runs, [inArea]: '' }),
    ).toEqual(missing.slice(1))
  })
})
