import { fileURLToPath } from 'node:url'

import { RuleTester } from 'oxlint/plugins-dev'

import { routeHeadRule } from './route-head.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'tsx' } } })
const filename = '/repo/apps/platform/src/routes/about.tsx'
const here = fileURLToPath(import.meta.url)
const layout = here.replace(/packages\/tools\/.*$/, 'apps/admin/src/routes/_authenticated.tsx')
const page = "export const Route = createFileRoute('/about')({ component: AboutPage })"

tester.run('conventions/route-head', routeHeadRule, {
  valid: [
    {
      filename,
      code: "export const Route = createFileRoute('/about')({ head: () => ({}), component: AboutPage })",
    },
    {
      filename,
      code: "export const Route = createFileRoute('/about')({ beforeLoad: () => { throw redirect({ to: '/' }) } })",
    },
    { filename: layout, code: page },
    { filename: '/repo/apps/platform/src/routes/__root.tsx', code: page },
    { filename: '/repo/apps/platform/src/routes/profile/route.tsx', code: page },
    { filename: '/repo/apps/platform/src/features/home/HomePage.tsx', code: page },
  ],
  invalid: [
    { filename, code: page, errors: [{ messageId: 'head' }] },
    {
      filename: '/repo/apps/admin/src/routes/_authenticated/team/$userId.tsx',
      code: page,
      errors: [{ messageId: 'head' }],
    },
  ],
})
