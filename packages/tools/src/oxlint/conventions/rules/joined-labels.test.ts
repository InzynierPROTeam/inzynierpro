import { RuleTester } from 'oxlint/plugins-dev'

import { joinedLabelsRule } from './joined-labels.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'tsx' } } })
const filename = '/repo/apps/platform/src/features/sources/utils.ts'
const view = '/repo/apps/platform/src/features/sources/components/Details.tsx'
const error = { messageId: 'join' }

tester.run('conventions/joined-labels', joinedLabelsRule, {
  valid: [
    { filename, code: "const label = joinWithDivider([abbreviation, title], ' · ')" },
    { filename, code: "const label = parts.join(', ')" },
    { filename, code: 'const title = `Egzamin – pytanie ${position}`' },
    { filename, code: 'const range = `${from}-${to}`' },
    { filename, code: 'const query = sql`SELECT ${total} - ${used}`' },
    { filename: view, code: 'const view = <span className="sr-only"> · Poprawna odpowiedź</span>' },
    { filename: view, code: 'const view = <span aria-hidden="true">•</span>' },
    { filename: view, code: 'const view = <p><time /> · {relative}</p>' },
    {
      filename: '/repo/packages/utils/src/seo.ts',
      code: 'const title = `${page} — ${suffix}`',
    },
    {
      filename: '/repo/apps/e2e/src/admin/content.spec.ts',
      code: 'const name = `${abbreviation} · ${unit}`',
    },
  ],
  invalid: [
    { filename, code: 'const label = `${abbreviation} · ${title}`', errors: [error] },
    { filename, code: 'const label = `${count} • ${total}`', errors: [error] },
    { filename, code: 'const suffix = `${label} · Liczba stron: ${pages}`', errors: [error] },
    { filename, code: 'const suffix = count !== null && ` · ${count}`', errors: [error] },
    { filename, code: 'const label = `${title} — ${edition}`', errors: [error] },
    { filename, code: 'const label = `${title} - ${edition}`', errors: [error] },
    { filename, code: "const label = parts.join(' · ')", errors: [error] },
    { filename: view, code: 'const view = <p>{hard} trudne · {easy} łatwe</p>', errors: [error] },
    { filename: view, code: "const view = <p>{result} ·{' '}{date}</p>", errors: [error] },
    { filename: view, code: 'const view = <p>Dokumenty · {pages}</p>', errors: [error] },
  ],
})
