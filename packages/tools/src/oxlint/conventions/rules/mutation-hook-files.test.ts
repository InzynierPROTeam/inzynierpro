import { RuleTester } from 'oxlint/plugins-dev'

import { mutationHookFilesRule } from './mutation-hook-files.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const code = 'export const useSave = () => useMutation({ mutationFn: save })'
const hook = '/repo/apps/admin/src/features/sources/hooks/useSaveMutation.ts'

tester.run('conventions/mutation-hook-files', mutationHookFilesRule, {
  valid: [
    { code, filename: hook },
    { code, filename: '/repo/apps/platform/src/features/auth/hooks/useSaveMutation.test.tsx' },
    { code, filename: '/repo/packages/queries/src/modules/save.ts' },
    {
      code: 'export const Save = () => useSaveMutation()',
      filename: '/repo/apps/admin/src/features/sources/components/Save.tsx',
    },
  ],
  invalid: [
    {
      code,
      filename: '/repo/apps/admin/src/features/sources/components/Save.tsx',
      errors: [{ messageId: 'misplaced' }],
    },
    {
      code,
      filename: '/repo/apps/admin/src/features/sources/hooks/useSave.ts',
      errors: [{ messageId: 'misplaced' }],
    },
    {
      code: 'export const useSaveMutation = () => [useMutation({}), useMutation({})]',
      filename: hook,
      errors: [{ messageId: 'second' }],
    },
  ],
})
