import { RuleTester } from 'oxlint/plugins-dev'

import { noMagicNumbersRule } from './no-magic-numbers.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const filename = '/repo/apps/api/src/quiz.ts'
const errors = [{ messageId: 'magic' }]

tester.run('conventions/no-magic-numbers', noMagicNumbersRule, {
  valid: [
    { filename, code: 'const quizCheckLimit = 5' },
    { filename, code: 'export const lifetime = Duration.days(365)' },
    { filename, code: 'const names = new Map([[-3, "a"]])' },
    { filename, code: 'const maximumSize = ByteSize.make(5 * bytesPerMebibyte)' },
    { filename, code: 'const rewards = { [streakBadge]: LearningXp.make(50) }' },
    { filename, code: 'export const pageLimits = [10, 50] as const' },
    { filename, code: 'const last = items.at(-1); const half = width / 2; const first = list[3]' },
    { filename, code: 'const read = (limit = 10) => limit' },
    { filename, code: 'type Step = 3 | 4' },
    { filename: filename.replace('.ts', '.test.ts'), code: 'expect(count).toBe(5)' },
  ],
  invalid: [
    { filename, code: 'const perfect = quiz.answeredCount >= 5', errors },
    { filename, code: 'const isBack = days === -7', errors },
    { filename, code: 'const short = () => id.slice(-8)', errors },
    { filename, code: 'const Name = Schema.String.check(Schema.isMaxLength(80))', errors },
    { filename, code: 'const request = () => ({ limit: PageLimit.make(10) })', errors },
    { filename, code: 'const run = () => { const limit = PageLimit.make(10) }', errors },
  ],
})
