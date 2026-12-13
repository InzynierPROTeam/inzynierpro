import { RuleTester } from 'oxlint/plugins-dev'

import { inlineContractValuesRule } from './inline-contract-values.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const filename = '/repo/packages/api-contracts/src/modules/study/responses.ts'

tester.run('conventions/inline-contract-values', inlineContractValuesRule, {
  valid: [
    { filename, code: 'export const Response = Schema.NullOr(Report)' },
    {
      filename,
      code: `const field = Schema.NullOr(Uuid)
        const result = Schema.Struct({ id: field, parent: field })`,
    },
    { filename, code: 'const errors=[Invalid] as const; get({error:errors});post({error:errors})' },
    {
      filename,
      code: `const Name = Schema.String.check(Schema.isNonEmpty())
        const data = Schema.Struct({ name: Name })`,
    },
    { filename, code: 'const labels=[A,B]; const data={labels}' },
    {
      filename,
      code: `const Details = Schema.Struct({ id: Uuid, child: Schema.NullOr(Item) })
        const result = Schema.Struct({ details: Details })`,
    },
  ],
  invalid: [
    {
      filename,
      code: `const Position = Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: 20 }))
        const dto = Schema.Struct({ position: Position })`,
      errors: [{ messageId: 'inline' }],
    },
    {
      filename,
      code: `const Target = Schema.Struct({ type: Kind, targetId: Uuid })
        const dto = Schema.Struct({ targets: Schema.Array(Target) })`,
      errors: [{ messageId: 'inline' }],
    },
    {
      filename,
      code: `const text = Schema.NullOr(Schema.String)
        const dto = Schema.Struct({ value: text })`,
      errors: [{ messageId: 'inline' }],
    },
    {
      filename,
      code: `const uuid = Schema.NullOr(Uuid)
        const dto = Schema.Struct({ id: uuid })`,
      errors: [{ messageId: 'inline' }],
    },
    {
      filename,
      code: `const Target = Schema.Struct({ type: Kind, targetId: Uuid })
        const dto = Schema.Struct({ target: Target })`,
      errors: [{ messageId: 'inline' }],
    },
    {
      filename,
      code: `const error = [InternalServerError, InvalidRequest] as const
        HttpApiEndpoint.get('List', '/', { error })`,
      errors: [{ messageId: 'inline' }],
    },
  ],
})
