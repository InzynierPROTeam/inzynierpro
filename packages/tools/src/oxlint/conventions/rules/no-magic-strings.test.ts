import { RuleTester } from 'oxlint/plugins-dev'

import { noMagicStringsRule } from './no-magic-strings.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const filename = '/repo/apps/platform/src/query.ts'
const errors = [{ messageId: 'magic' }]

tester.run('conventions/no-magic-strings', noMagicStringsRule, {
  valid: [
    { filename, code: 'const done = item.status === doneStatus' },
    { filename, code: "const blank = text === ''" },
    { filename, code: "const isText = typeof value === 'string'" },
    { filename, code: "const label = 'Zapisz'" },
    { filename, code: 'Match.when(doneStatus, () => null)' },
    { filename, code: "Match.tag('NotFound', () => null)" },
    { filename: filename.replace('.ts', '.test.ts'), code: "const done = status === 'done'" },
  ],
  invalid: [
    { filename, code: "const done = item.status === 'done'", errors },
    { filename, code: "const open = 'done' !== status", errors },
    { filename, code: "switch (kind) { case 'note': break }", errors },
    { filename, code: "Match.when('done', () => null)", errors },
    { filename, code: "Match.whenOr('done', 'open', () => null)", errors: [...errors, ...errors] },
  ],
})
