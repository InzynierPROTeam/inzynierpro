import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { RuleTester } from 'oxlint/plugins-dev'

import { workspaceImports } from './architecture.ts'

const file = (workspace: string, name = 'example.ts') => resolve('/repo', workspace, 'src', name)

const inRepository = (path: string) =>
  fileURLToPath(new URL(`../../../../${path}`, import.meta.url))

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })

tester.run('architecture/workspace-imports', workspaceImports, {
  valid: [
    {
      filename: file('apps/platform', 'features/study/test/fixtures.ts'),
      code: 'import "@inzpro/testing/http"',
    },
    {
      filename: file('apps/platform', 'features/study/test/fixtures.ts'),
      code: 'import "~platform/features/notes/test/fixtures"',
    },
    {
      filename: file('packages/domain', 'test/fixtures.ts'),
      code: 'import "@inzpro/testing/http"',
    },

    {
      filename: file('packages/utils'),
      code: 'import "@inzpro/domain/modules/preparation/exam-access"',
    },

    { filename: file('packages/utils'), code: 'export const value = 1' },
    { filename: file('packages/utils'), code: 'import "./string"' },
    { filename: file('packages/utils'), code: 'import "~utils/string"' },
    { filename: file('packages/api-client'), code: 'import "@inzpro/api-contracts/api"' },
    { filename: file('packages/api-client'), code: 'import "@inzpro/rich-content/rich-content"' },
    { filename: file('packages/queries'), code: 'import "@inzpro/rich-content/rich-content"' },
    { filename: file('apps/platform'), code: 'import "@inzpro/ui/button"' },
    { filename: file('apps/platform'), code: 'import "@inzpro/auth-client"' },
    { filename: file('apps/api'), code: 'import "@inzpro/backend/http"' },
    { filename: file('apps/worker'), code: 'import "@inzpro/backend/worker"' },
    { filename: file('packages/backend'), code: 'import "@inzpro/auth"' },
    {
      filename: file('packages/backend', 'testing/TestAccounts.ts'),
      code: 'import "@inzpro/auth-client"',
    },
    {
      filename: file('packages/backend', 'modules/learning/testing/Fixtures.ts'),
      code: 'import "@inzpro/testing/cookie-jar"',
    },
    {
      filename: inRepository('apps/api/src/example.ts'),
      code: 'import "@inzpro/backend/database"',
    },
    { filename: file('packages/auth'), code: 'import "@inzpro/redis"' },
    {
      filename: file('packages/api-client', 'action.test.ts'),
      code: 'import "@inzpro/testing/http"',
    },
    { filename: file('packages/testing'), code: 'import "./fixture"' },
    {
      filename: file('apps/api', 'test/api-server.ts'),
      code: 'import "@inzpro/testing/cookie-jar"',
    },
    {
      filename: file('apps/e2e', 'fixtures/shared/auth.ts'),
      code: 'import "@inzpro/testing/cookie-jar"',
    },
    { filename: file('apps/api', 'modules/x.test.ts'), code: 'import "~api/test/api-server"' },
    { filename: file('packages/utils', 'date.test.ts'), code: 'import "node:assert"' },
    { filename: file('apps/api'), code: 'import "node:http"' },
    { filename: file('packages/utils'), code: 'export type X = import("./types").X' },
  ],
  invalid: [
    {
      filename: file('apps/api'),
      code: 'import "@inzpro/auth"',
      errors: [{ messageId: 'dependency' }],
    },
    {
      filename: file('apps/worker'),
      code: 'import "@inzpro/db"',
      errors: [{ messageId: 'dependency' }],
    },
    {
      filename: file('packages/backend'),
      code: 'import "@inzpro/auth-client"',
      errors: [{ messageId: 'dependency' }],
    },
    {
      filename: file('packages/backend'),
      code: 'import "@inzpro/tools/architecture-policy"',
      errors: [{ messageId: 'dependency' }],
    },
    {
      filename: file('packages/backend', 'layers.ts'),
      code: 'import "./testing/Clock.js"',
      errors: [{ messageId: 'testOnly' }],
    },
    {
      filename: file('packages/backend', 'modules/learning/layers.ts'),
      code: 'import "./testing/Fixtures.js"',
      errors: [{ messageId: 'testOnly' }],
    },
    {
      filename: inRepository('apps/api/src/example.ts'),
      code: 'import "@inzpro/backend/layers"',
      errors: [{ messageId: 'notExported' }],
    },
    {
      filename: file('apps/platform', 'features/study/actions.ts'),
      code: 'import "~platform/features/study/test/fixtures"',
      errors: [{ messageId: 'testOnly' }],
    },
    {
      filename: file('apps/platform', 'features/study/actions.ts'),
      code: 'import "./test/fixtures"',
      errors: [{ messageId: 'testOnly' }],
    },
    {
      filename: file('apps/platform', 'features/study/actions.ts'),
      code: 'import "@inzpro/queries/test/fixtures"',
      errors: [{ messageId: 'testOnly' }],
    },
    {
      filename: file('apps/platform', 'features/study/actions.ts'),
      code: 'import "@inzpro/queries/features/study/test/fixtures"',
      errors: [{ messageId: 'testOnly' }],
    },

    {
      filename: file('packages/domain'),
      code: 'import "@inzpro/utils/exam-access"',
      errors: [{ messageId: 'dependency' }],
    },

    {
      filename: file('packages/utils'),
      code: 'import "@inzpro/db"',
      errors: [{ messageId: 'dependency' }],
    },
    {
      filename: file('packages/ui'),
      code: 'export { query } from "@inzpro/queries/modules/health"',
      errors: [{ messageId: 'dependency' }],
    },
    {
      filename: file('packages/api-client'),
      code: 'import "../../api-contracts/src/api"',
      errors: [{ messageId: 'packagePath' }],
    },
    {
      filename: file('packages/api-client'),
      code: 'import "~api-contracts/api"',
      errors: [{ messageId: 'packagePath' }],
    },
    {
      filename: file('apps/platform'),
      code: 'import "@inzpro/db"',
      errors: [{ messageId: 'dependency' }],
    },
    {
      filename: file('apps/platform'),
      code: 'import "@inzpro/auth"',
      errors: [{ messageId: 'dependency' }],
    },
    {
      filename: file('apps/platform'),
      code: 'import "@inzpro/redis"',
      errors: [{ messageId: 'dependency' }],
    },
    {
      filename: file('packages/auth-client'),
      code: 'import type { BetterAuth } from "@inzpro/auth"',
      errors: [{ messageId: 'dependency' }],
    },
    {
      filename: file('packages/utils'),
      code: 'import "../../../apps/api/src/api"',
      errors: [{ messageId: 'dependency' }],
    },
    {
      filename: file('apps/platform'),
      code: 'import "~api/api"',
      errors: [{ messageId: 'dependency' }],
    },
    {
      filename: file('packages/utils'),
      code: 'import "react"',
      errors: [{ messageId: 'platform' }],
    },
    {
      filename: file('packages/config'),
      code: 'import "node:fs"',
      errors: [{ messageId: 'platform' }],
    },
    {
      filename: file('packages/utils'),
      code: 'import type { X } from "@inzpro/db"',
      errors: [{ messageId: 'dependency' }],
    },
    {
      filename: file('packages/utils'),
      code: 'export type X = import("@inzpro/db").X',
      errors: [{ messageId: 'dependency' }],
    },
    {
      filename: file('packages/utils'),
      code: 'export const load = () => import("@inzpro/db")',
      errors: [{ messageId: 'dependency' }],
    },
    {
      filename: file('packages/utils'),
      code: 'export const load = () => import(`@inzpro/db`)',
      errors: [{ messageId: 'dependency' }],
    },
    {
      filename: file('packages/utils'),
      code: 'const value = require("@inzpro/db")',
      errors: [{ messageId: 'dependency' }],
    },
    {
      filename: file('packages/api-client'),
      code: 'import "@inzpro/testing/http"',
      errors: [{ messageId: 'testOnly' }],
    },
    {
      filename: file('packages/utils'),
      code: 'import "./date.test.ts"',
      errors: [{ messageId: 'testOnly' }],
    },
    {
      filename: file('apps/api', 'http.ts'),
      code: 'import "~api/test/api-server"',
      errors: [{ messageId: 'testOnly' }],
    },
    {
      filename: file('apps/api', 'modules/http.ts'),
      code: 'import "../test/api-server"',
      errors: [{ messageId: 'testOnly' }],
    },
  ],
})
