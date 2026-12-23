import { RuleTester } from 'oxlint/plugins-dev'

import { schemaDerivedTypesRule } from './schema-derived-types.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const error = { messageId: 'derived' }
const filename = '/repo/packages/api-contracts/src/modules/study/responses.ts'
const schema = 'export const Session = Schema.Struct({ id: SessionId })\n'

tester.run('conventions/schema-derived-types', schemaDerivedTypesRule, {
  valid: [
    { filename, code: `${schema}export type Session = typeof Session.Type` },
    {
      filename,
      code: `${schema}export interface Session extends Readonly<typeof Session.Type> {}`,
    },
    { filename, code: `${schema}export type SessionView = { readonly id: string }` },
    { filename, code: 'const Session = makeSession()\ntype Session = { readonly id: string }' },
    {
      filename,
      code: 'interface Node { readonly children: ReadonlyArray<Node> }\nconst Node: Schema.Codec<Node> = Schema.Struct({})',
    },
  ],
  invalid: [
    { filename, code: `${schema}export type Session = { readonly id: string }`, errors: [error] },
    { filename, code: `${schema}export type Session = typeof SessionRow.Type`, errors: [error] },
    { filename, code: `${schema}interface Session { readonly id: string }`, errors: [error] },
    {
      filename,
      code: "const Status = Schema.String.pipe(Schema.brand('Status'))\ntype Status = string",
      errors: [error],
    },
  ],
})
