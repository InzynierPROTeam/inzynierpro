import { RuleTester } from 'oxlint/plugins-dev'

import { buttonSizePropRule } from './button-size-prop.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'tsx' } } })
const filename = '/repo/apps/platform/src/features/sources/components/UnitLinkedQuestions.tsx'
const error = { messageId: 'sizeClass' }

tester.run('conventions/button-size-prop', buttonSizePropRule, {
  valid: [
    { filename, code: 'const view = <Button size="icon-xs" />' },
    { filename, code: 'const view = <Button size="empty" className="relative rounded-sm" />' },
    { filename, code: 'const view = <Button size="empty" className="[&_svg]:size-4 w-full" />' },
    { filename, code: 'const view = <Button size="icon-lg" className="max-lg:size-8" />' },
    { filename, code: 'const view = <Spinner className="size-4" />' },
    {
      filename: '/repo/apps/platform/src/features/sources/components/Unit.test.tsx',
      code: 'const view = <Button className="size-7" />',
    },
  ],
  invalid: [
    { filename, code: 'const view = <Button size="empty" className="size-7" />', errors: [error] },
    {
      filename,
      code: 'const view = <Button size="empty" className="max-sm:size-5" />',
      errors: [error],
    },
    {
      filename,
      code: "const view = <Button size='empty' className={cx('relative', open && 'size-[18px]')} />",
      errors: [error],
    },
    {
      filename: '/repo/packages/ui/src/components/document-outline.tsx',
      code: 'const view = <Trigger render={<Button size="empty" className="size-7" />} />',
      errors: [error],
    },
  ],
})
