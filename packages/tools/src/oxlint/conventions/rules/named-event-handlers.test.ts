import { RuleTester } from 'oxlint/plugins-dev'

import { namedEventHandlersRule } from './named-event-handlers.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'tsx' } } })
const error = { messageId: 'inline' }
const filename = '/repo/apps/platform/src/features/written/components/Session.tsx'

tester.run('conventions/named-event-handlers', namedEventHandlersRule, {
  valid: [
    { filename, code: 'const C = () => <Button onClick={startSession} />' },
    { filename, code: 'const C = () => <Button onClick={() => void selectPath(path.id)} />' },
    { filename, code: 'const C = () => <Button onClick={() => { void selectPath(path.id) }} />' },
    {
      filename,
      code: 'const C = () => <Input onChange={event => field.handleChange(event.target.value)} />',
    },
    {
      filename,
      code: 'const C = () => <Input\n  onChange={event => field.handleChange(event.target.value)}\n/>',
    },
    {
      filename: '/repo/packages/ui/src/components/radio-group.tsx',
      code: 'const C = () => <Radio onClick={() => { select(value); close() }} />',
    },
  ],
  invalid: [
    {
      filename,
      code: 'const C = () => <Input onChange={event =>\n  field.handleChange(event.target.value)\n} />',
      errors: [error],
    },
    {
      filename,
      code: 'const C = () => <Button onClick={() => {\n  void selectPath(path.id)\n}} />',
      errors: [error],
    },
    {
      filename,
      code: 'const C = () => <Button onClick={() =>\n  open ? close() : show({ id })\n} />',
      errors: [error],
    },
    {
      filename,
      code: 'const C = () => <Button onClick={() => { reset(); close() }} />',
      errors: [error],
    },
    {
      filename,
      code: 'const C = () => <Button onClick={async () => { const result = await save(); navigate(result) }} />',
      errors: [error],
    },
    {
      filename,
      code: 'const C = () => <Form onSubmit={function () { if (valid) submit() }} />',
      errors: [error],
    },
  ],
})
