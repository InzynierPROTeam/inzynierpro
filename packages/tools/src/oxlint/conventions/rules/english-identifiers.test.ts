import { RuleTester } from 'oxlint/plugins-dev'

import { englishIdentifiersRule } from './english-identifiers.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const filename = '/repo/apps/platform/src/features/auth/SignIn.test.ts'

tester.run('conventions/english-identifiers', englishIdentifiersRule, {
  valid: [
    { filename, code: "const label = 'Zaloguj się'" },
    { filename, code: "test('signs in', () => { expect(label).toBe('Zaloguj się') })" },
    { filename, code: "it('shows the InżynierPRO logo', () => {})" },
    { filename, code: "toast('Błąd')" },
  ],
  invalid: [
    { filename, code: 'const ścieżka = 1', errors: [{ messageId: 'identifier' }] },
    { filename, code: "it('loguje użytkownika', () => {})", errors: [{ messageId: 'title' }] },
    {
      filename,
      code: "test.describe('logowanie się', () => {})",
      errors: [{ messageId: 'title' }],
    },
    {
      filename,
      code: "it.each([1])('zwraca błąd', () => {})",
      errors: [{ messageId: 'title' }],
    },
  ],
})
