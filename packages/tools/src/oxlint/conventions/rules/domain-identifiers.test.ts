import { RuleTester } from 'oxlint/plugins-dev'

import { domainIdentifiersRule } from './domain-identifiers.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const filename = '/repo/packages/domain/src/modules/learning-content/question-answer.ts'
const study = '/repo/packages/backend/src/modules/study'
const model = `${study}/domain/StudySession.ts`
const branded = { messageId: 'branded' }

tester.run('conventions/domain-identifiers', domainIdentifiersRule, {
  valid: [
    { filename: model, code: 'type Session = { readonly userId: UserId; readonly title: string }' },
    {
      filename: model,
      code: 'const Session = Schema.Struct({ userId: UserId, title: Schema.String })',
    },
    {
      filename: model,
      code: "const Key = Schema.Struct({ sessionId: Schema.String.pipe(Schema.brand('Id')) })",
    },
    { filename: model, code: 'type Payment = { readonly paid: string; readonly valid: string }' },
    {
      filename: `${study}/infrastructure/persistence/SessionStatements.ts`,
      code: 'const load = (userId: string) => userId',
    },
    {
      filename,
      code: "import { Uuid } from '~domain/common/id.js'; export const AnswerId = Uuid.pipe(Schema.brand('AnswerId'))",
    },
    {
      filename,
      code: "import { Uuid as BaseId } from '~domain/common/id.js'; export const AnswerId = BaseId.pipe(Schema.brand('AnswerId'))",
    },
    { filename, code: 'export type AnswerId = typeof AnswerId.Type' },
    { filename, code: 'export const QuestionCount = Schema.Int' },
    {
      filename: '/repo/packages/domain/src/common/id.ts',
      code: 'export const Uuid = Schema.String.check(Schema.isUUID())',
    },
    { filename: filename.replace('.ts', '.test.ts'), code: 'export const invalidId = "invalid"' },
  ],
  invalid: [
    { filename: model, code: 'type Session = { readonly userId: string }', errors: [branded] },
    {
      filename: model,
      code: 'type Session = { readonly pathIds: ReadonlyArray<string> }',
      errors: [branded],
    },
    {
      filename: model,
      code: 'type Session = { readonly ids: readonly string[] }',
      errors: [branded],
    },
    {
      filename: `${study}/application/StartSessionCommand.ts`,
      code: 'const start = (pathId: string) => pathId',
      errors: [branded],
    },
    {
      filename: `${study}/application/ports/SessionReader.ts`,
      code: 'const Session = Schema.Struct({ userId: Schema.String, noteId: Schema.NullOr(Schema.NonEmptyString) })',
      errors: [branded, branded],
    },
    {
      filename,
      code: "import { Uuid } from '~domain/common/id.js'; export const AnswerId = Uuid.pipe()",
      errors: [{ messageId: 'uuid' }],
    },
    {
      filename,
      code: "export const AnswerId = Schema.String.check(Schema.isUUID()).pipe(Schema.brand('AnswerId'))",
      errors: [{ messageId: 'uuid' }],
    },
    {
      filename,
      code: "export const AnswerId = Schema.String.pipe(Schema.brand('AnswerId'))",
      errors: [{ messageId: 'uuid' }],
    },
    {
      filename,
      code: "const Uuid = Schema.String; export const AnswerId = Uuid.pipe(Schema.brand('AnswerId'))",
      errors: [{ messageId: 'uuid' }],
    },
    {
      filename: filename.replace('question-answer.ts', 'question-answer-id.ts'),
      code: 'export type AnswerId = string',
      errors: [{ messageId: 'filename' }],
    },
  ],
})
