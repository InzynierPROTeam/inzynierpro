import { RuleTester } from 'oxlint/plugins-dev'

import { formRevalidateLogicRule } from './form-revalidate-logic.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const filename = '/repo/apps/platform/src/features/auth/components/SignInForm.tsx'

tester.run('conventions/form-revalidate-logic', formRevalidateLogicRule, {
  valid: [
    {
      filename,
      code: 'useForm({ validationLogic: revalidateLogic(), validators: { onDynamic: schema } })',
    },
    { filename, code: 'useForm({ defaultValues: { search: "" } })' },
  ],
  invalid: [
    {
      filename,
      code: 'useForm({ validators: { onChange: schema } })',
      errors: [{ messageId: 'logic' }],
    },
  ],
})
