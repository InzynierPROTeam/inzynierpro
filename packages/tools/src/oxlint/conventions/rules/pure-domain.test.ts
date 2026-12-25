import { RuleTester } from 'oxlint/plugins-dev'

import { pureDomainRule } from './pure-domain.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const error = { messageId: 'impure' }
const file = (path: string) => `/repo/packages/backend/src/modules/study/${path}`

const impure = [
  'const sent = fetch(url)',
  'const bytes = crypto.getRandomValues(new Uint8Array(8))',
  'const now = globalThis.Date.now()',
  "import { DateTime as Time } from 'effect'; const now = Time.now",
  "import * as Time from 'effect/DateTime'; const now = Time.now",
  "import { now } from 'effect/DateTime'",
  "import { DateTime } from 'effect'; const Time = DateTime; const now = Time.now",
  "import { DateTime } from 'effect'; const { now } = DateTime",
  "import * as E from 'effect'; const now = E.DateTime.nowUnsafe()",
].map(code => ({ filename: file('domain/StudyClockPolicy.ts'), code, errors: [error] }))

const escaping = [
  "import { DateTime } from 'effect'; const past = DateTime.isPast(at)",
  "import { DateTime } from 'effect'; const past = DateTime.isPastUnsafe(at)",
  "import { DateTime } from 'effect'; const open = DateTime.isFuture(at)",
  "import { DateTime } from 'effect'; const open = DateTime.isFutureUnsafe(at)",
  "import { DateTime } from 'effect'; const now = DateTime.nowInCurrentZone",
  "import { DateTime } from 'effect'; const zone = DateTime.zoneMakeLocal()",
  "import { DateTime } from 'effect'; const at = DateTime['nowUnsafe']()",
  "import { DateTime } from 'effect'; const read = DateTime[name]",
  "import { isPastUnsafe } from 'effect/DateTime'",
  'const maths = Math; const order = maths.random()',
  'const { random } = Math',
  "const order = Math['random']()",
  'const order = shuffle(items, Math)',
  'const started = process.hrtime.bigint()',
  "const url = process['env']",
  'const host = process',
  'const origin = performance.timeOrigin',
  'const clock = performance',
].map(code => ({ filename: file('domain/StudyClockPolicy.ts'), code, errors: [error] }))

const reachingOut = [
  'const started = process.hrtime.bigint()',
  "const url = process['env']",
  'const url = process[name]',
  'const directory = process.cwd()',
  "const id = globalThis['crypto']",
  'const url = process.env.URL',
  'const sent = fetch(url)',
  'const id = crypto.randomUUID()',
  'const request = fetch',
  'const { env } = process',
  'const host = window.location',
  'const host = self.location',
  'const host = global.location',
].map(code => ({ filename: file('application/StartSessionCommand.ts'), code, errors: [error] }))

tester.run('conventions/pure-domain', pureDomainRule, {
  valid: [
    {
      filename: file('domain/StudyClockPolicy.ts'),
      code: "import { DateTime } from 'effect'; const top = Math.max(1, Math.floor(total)); const zone = DateTime.zoneMakeNamedUnsafe(name); const rounded = items.map(Math.abs)",
    },
    {
      filename: file('domain/StudyClockPolicy.ts'),
      code: 'const job = { process: 1, performance: 2 }; const taken = job.process + job.performance',
    },
    {
      filename: file('application/StartSessionCommand.ts'),
      code: 'const top = Math.random(); const at = performance.now(); const item = rows[index]',
    },
    {
      filename: file('domain/StudyClockPolicy.ts'),
      code: 'const open = (window) => window.start; const self = { id: 1 }; const id = self.id',
    },
    {
      filename: file('application/StartSessionCommand.ts'),
      code: "import { fetch } from './Catalogue.js'; const value = { process: 1, fetch: fetch() }; type Request = typeof globalThis",
    },
    {
      filename: file('domain/StudyClockPolicy.ts'),
      code: "import { DateTime, Effect } from 'effect'; const later = DateTime.add(at, { minutes: 1 })",
    },
    {
      filename: file('domain/StudySessionDecider.ts'),
      code: "import { Effect } from 'effect'; const decided = Effect.fail(new SessionEnded())",
    },
    {
      filename: file('application/StartSessionCommand.ts'),
      code: 'const run = Effect.gen(function* () { return yield* DateTime.now })',
    },
    {
      filename: file('domain/StudyClockPolicy.test.ts'),
      code: "import { Random } from 'effect'; const now = DateTime.now",
    },
    {
      filename: file('domain/StudySession.ts'),
      code: "import type { Random } from 'effect'",
    },
  ],
  invalid: [
    ...impure,
    ...escaping,
    ...reachingOut,
    {
      filename: file('domain/StudyClockPolicy.ts'),
      code: "import { Config } from 'effect'",
      errors: [error],
    },
    {
      filename: file('domain/StudyClockPolicy.ts'),
      code: 'const limit = process.env.LIMIT',
      errors: [error],
    },
    {
      filename: file('domain/StudyClockPolicy.ts'),
      code: 'const wait = Effect.sleep(second)',
      errors: [error],
    },
    {
      filename: file('domain/StudySessionDecider.ts'),
      code: 'const now = DateTime.now',
      errors: [error],
    },
    {
      filename: file('domain/StudyDrawPolicy.ts'),
      code: "import { Random } from 'effect'",
      errors: [error],
    },
    {
      filename: file('domain/StudyDrawPolicy.ts'),
      code: 'const order = Math.random()',
      errors: [error],
    },
    {
      filename: file('domain/StudyClockPolicy.ts'),
      code: "import { currentTimeMillis } from 'effect/Clock'",
      errors: [error],
    },
    {
      filename: file('domain/StudyRepository.ts'),
      code: "class Store extends Context.Service<Store, object>()('Store') {}",
      errors: [error],
    },
    {
      filename: file('domain/StudyContentPolicy.ts'),
      code: 'const loaded = Effect.promise(load)',
      errors: [error],
    },
  ],
})
