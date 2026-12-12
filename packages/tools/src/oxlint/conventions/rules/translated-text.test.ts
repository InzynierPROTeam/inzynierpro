import { RuleTester } from 'oxlint/plugins-dev'

import { translatedTextRule } from './translated-text.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'tsx' } } })
const error = { messageId: 'text' }
const filename = '/repo/apps/admin/src/features/team/TeamPage.tsx'

tester.run('conventions/translated-text', translatedTextRule, {
  valid: [
    { filename, code: "const C = () => <h1>{m['team.title']()}</h1>" },
    { filename, code: "const C = () => <Input aria-label={m['team.search']()} />" },
    { filename, code: 'const C = () => <p>{count} / {total} · 100%</p>' },
    { filename, code: 'const C = () => <div className="flex gap-2" data-slot="row" />' },
    { filename, code: "const C = () => <Button variant={active ? 'secondary' : 'ghost'} />" },
    {
      filename: '/repo/apps/platform/src/features/home/HomePage.tsx',
      code: 'const C = () => <h1>Start</h1>',
    },
    {
      filename: '/repo/apps/admin/src/features/team/TeamPage.test.tsx',
      code: 'const C = () => <h1>Start</h1>',
    },
  ],
  invalid: [
    { filename, code: 'const C = () => <h1>Zespół</h1>', errors: [error] },
    { filename, code: "const C = () => <p>{'Save'}</p>", errors: [error] },
    { filename, code: "const C = () => <p>{busy ? 'Saving' : label}</p>", errors: [error] },
    { filename, code: 'const C = () => <p>{`${count} people`}</p>', errors: [error] },
    { filename, code: 'const C = () => <Input placeholder="E-mail" />', errors: [error] },
    { filename, code: "const C = () => <Button aria-label={'Open menu'} />", errors: [error] },
  ],
})
