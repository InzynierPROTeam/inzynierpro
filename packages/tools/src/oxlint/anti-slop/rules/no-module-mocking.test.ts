import { RuleTester } from 'oxlint/plugins-dev'

import { noModuleMockingRule } from './no-module-mocking.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const error = { messageId: 'moduleMock' }
const double = { messageId: 'globalDouble' }
const filename = '/repo/packages/backend/src/modules/gamification/application/A.test.ts'

tester.run('anti-slop/no-module-mocking', noModuleMockingRule, {
  valid: [
    'const store = new InMemoryUserStore();',
    "vi.spyOn(store, 'save');",
    {
      filename: '/repo/packages/backend/src/testing/legacy/a.ts',
      code: "vi.spyOn(store, 'save');",
    },
    { filename, code: 'vi.fn(); store.spyOn()' },
    'const vi = { mock() {} }; vi.mock();',
    'function test(jest: { mock(): void }) { jest.mock(); }',
    "import { vi as localVi } from './helpers'; localVi.mock('./module');",
  ],
  invalid: [
    { filename, code: "vi.spyOn(store, 'save');", errors: [double] },
    { filename, code: 'vi.useFakeTimers();', errors: [double] },
    { filename, code: 'vi.setSystemTime(0);', errors: [double] },
    { filename, code: "vi.stubEnv('LIMIT', '1');", errors: [double] },
    {
      filename,
      code: "import { vi } from 'vitest'; vi.stubGlobal('fetch', fake);",
      errors: [double],
    },
    { code: "vi.mock('./user-store');", errors: [error] },
    { code: "jest.mock('./user-store');", errors: [error] },
    { code: "vi['doMock']('./user-store');", errors: [error] },
    { code: "jest.unstable_mockModule('./user-store');", errors: [error] },
    { code: "import { vi } from 'vitest'; vi.mock('./user-store');", errors: [error] },
    {
      code: "import { vi as testApi } from 'vitest'; testApi.mock('./user-store');",
      errors: [error],
    },
    {
      code: "import { jest } from '@jest/globals'; jest.mock('./user-store');",
      errors: [error],
    },
  ],
})
