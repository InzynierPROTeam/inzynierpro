import { RuleTester } from 'oxlint/plugins-dev'

import { justifiedTestIdsRule } from './justified-test-ids.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'tsx' } } })
const filename = '/repo/apps/e2e/src/platform/account/account.spec.ts'
const error = { messageId: 'testId' }

tester.run('conventions/justified-test-ids', justifiedTestIdsRule, {
  valid: [
    { filename, code: "page.getByRole('button', { name: 'Zaloguj się' })" },
    { filename, code: "// TESTID: the canvas has no role\npage.getByTestId('chart')" },
  ],
  invalid: [
    { filename, code: "page.getByTestId('chart')", errors: [error] },
    { filename, code: "// the chart\nscreen.queryAllByTestId('chart')", errors: [error] },
    {
      filename: '/repo/apps/platform/src/components/Chart.tsx',
      code: 'const view = <div data-testid="chart" />',
      errors: [error],
    },
  ],
})
