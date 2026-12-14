import { RuleTester } from 'oxlint/plugins-dev'

import { formSchemaLocationRule } from './form-schema-location.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const filename = '/repo/apps/platform/src/features/notes/components/NoteForm.ts'
const errors = [{ messageId: 'location' }]

const form = (schema: string) =>
  `useForm({ validators: { onDynamic: Schema.toStandardSchemaV1(${schema}) } })`

tester.run('conventions/form-schema-location', formSchemaLocationRule, {
  valid: [
    { filename, code: `const noteSchema = Schema.Struct({}); ${form('noteSchema')}` },
    {
      filename,
      code: `import { noteText } from '../validation'; ${form('Schema.Struct({ text: noteText })')}`,
    },
    {
      filename,
      code: "import { NoteSearch } from '../validation'; createFileRoute({ validateSearch: Schema.toStandardSchemaV1(NoteSearch) })",
    },
  ],
  invalid: [
    { filename, code: `import { noteSchema } from '../validation'; ${form('noteSchema')}`, errors },
    {
      filename,
      code: `import { noteSchema } from '~platform/features/notes/validation'; ${form('Schema.toType(noteSchema())')}`,
      errors,
    },
  ],
})
