import { RuleTester } from 'oxlint/plugins-dev'

import { sharedFormattingRule } from './shared-formatting.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const filename = '/repo/apps/platform/src/features/home/utils.ts'
const error = { messageId: 'shared' }

tester.run('conventions/shared-formatting', sharedFormattingRule, {
  valid: [
    { filename, code: 'const label = formatNumber(total)' },
    { filename, code: 'type Options = Intl.DateTimeFormatOptions' },
    { filename: '/repo/packages/utils/src/number.ts', code: "new Intl.NumberFormat('pl')" },
    {
      filename: '/repo/apps/platform/src/features/home/utils.test.ts',
      code: "new Intl.NumberFormat('pl')",
    },
  ],
  invalid: [
    { filename, code: "new Intl.PluralRules('pl-PL')", errors: [error] },
    { filename, code: "Intl.NumberFormat('pl').format(total)", errors: [error] },
    { filename, code: "total.toLocaleString('pl-PL')", errors: [error] },
    { filename, code: 'date.toLocaleDateString()', errors: [error] },
  ],
})
