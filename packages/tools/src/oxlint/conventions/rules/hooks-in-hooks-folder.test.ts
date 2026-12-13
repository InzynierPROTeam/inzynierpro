import { RuleTester } from 'oxlint/plugins-dev'

import { hooksInHooksFolderRule } from './hooks-in-hooks-folder.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const error = { messageId: 'misplaced' }
const code = 'export const useThing = () => 1'

tester.run('conventions/hooks-in-hooks-folder', hooksInHooksFolderRule, {
  valid: [
    { code, filename: '/repo/apps/platform/src/hooks/events/useEvent.ts' },
    { code, filename: '/repo/apps/platform/src/features/auth/hooks/session/useSignOut.ts' },
    { code, filename: '/repo/apps/platform/src/hooks/useThing.ts' },
    { code, filename: '/repo/apps/platform/src/features/auth/hooks/useSignOutMutation.ts' },
    {
      code: 'export const signOut = () => useThing()',
      filename: '/repo/apps/platform/src/features/auth/actions.ts',
    },
    {
      code: 'const { useAppForm } = createFormHook()',
      filename: '/repo/apps/platform/src/features/auth/form.ts',
    },
    {
      code: 'const useSession = vi.fn()',
      filename: '/repo/apps/platform/src/features/auth/actions.test.ts',
    },
    { code: 'const useCase = run', filename: '/repo/apps/api/src/lib/run.ts' },
    { code, filename: '/repo/packages/ui/src/components/useless.ts' },
    { code, filename: '/repo/packages/react-utils/src/useTheme.ts' },
  ],
  invalid: [
    { code, filename: '/repo/apps/platform/src/lib/hooks/useApi.ts', errors: [error] },
    { code, filename: '/repo/apps/platform/src/features/auth/useSignOut.ts', errors: [error] },
    { code, filename: '/repo/apps/platform/src/lib/useApi.tsx', errors: [error] },
    { code, filename: '/repo/apps/platform/src/features/auth/actions.ts', errors: [error] },
    {
      code: 'export function useSession() {}',
      filename: '/repo/apps/platform/src/features/auth/components/UserCard.tsx',
      errors: [error],
    },
  ],
})
