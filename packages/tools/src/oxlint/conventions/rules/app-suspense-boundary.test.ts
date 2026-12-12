import { RuleTester } from 'oxlint/plugins-dev'

import { appSuspenseBoundaryRule } from './app-suspense-boundary.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'tsx' } } })
const filename = '/repo/apps/platform/src/features/home/components/HeroSection.tsx'
const source = "'@inzpro/ui/components/containers/suspense-query-boundary'"
const error = { messageId: 'boundary' }

tester.run('conventions/app-suspense-boundary', appSuspenseBoundaryRule, {
  valid: [
    {
      filename: '/repo/apps/admin/src/components/SuspenseQueryBoundary.tsx',
      code: `import { SuspenseQuery } from ${source}`,
    },
    { filename, code: `import type { ErrorFallbackProps } from ${source}` },
    { filename, code: `import { type ErrorFallbackProps } from ${source}` },
    {
      filename,
      code: "import { SuspenseQuery } from '~platform/components/SuspenseQueryBoundary'",
    },
    {
      filename: '/repo/packages/ui/src/components/containers/in-view.tsx',
      code: `import { SuspenseQuery } from ${source}`,
    },
  ],
  invalid: [
    { filename, code: `import { SuspenseQuery } from ${source}`, errors: [error] },
    {
      filename: '/repo/apps/admin/src/components/QueryBoundary.tsx',
      code: "import { SuspenseInfiniteQuery } from '@inzpro/ui/components/containers/suspense-infinite-query-boundary'",
      errors: [error],
    },
  ],
})
