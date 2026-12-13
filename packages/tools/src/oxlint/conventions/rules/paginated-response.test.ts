import { RuleTester } from 'oxlint/plugins-dev'

import { paginatedResponseRule } from './paginated-response.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const filename = '/repo/packages/api-contracts/src/modules/study/responses.ts'

tester.run('conventions/paginated-response', paginatedResponseRule, {
  valid: [
    { filename, code: 'export const Reports = OffsetPaginatedResponse(Report)' },
    { filename, code: 'export const Settings = Schema.Struct({options:Schema.Array(Option)})' },
    {
      filename,
      code: `const Page = CursorPaginatedResponse(Item)
        HttpApiEndpoint.get('List', '/', { success: Page })`,
    },
    { filename, code: "HttpApiEndpoint.get('List','/',{success:CursorPaginatedResponse(Item)})" },
  ],
  invalid: [
    {
      filename,
      code: 'const Response = Schema.Struct({ success: CursorPaginatedResponse(Question) })',
      errors: [{ messageId: 'nested' }],
    },
    {
      filename,
      code: `export const Reports = Schema.Struct({
          sources: OffsetPaginatedResponse(Source),
          previews: Schema.Array(Preview),
        })`,
      errors: [{ messageId: 'nested' }],
    },
    {
      filename,
      code: `const Page = CursorPaginatedResponse(Item)
        export const Result = Schema.Struct({ items: Page })`,
      errors: [{ messageId: 'nested' }],
    },
    {
      filename,
      code: `import { OffsetPaginatedResponse as Page } from '~api-contracts/utils/pagination.js'
        const Result = Schema.Struct({ items: Page(Item) })`,
      errors: [{ messageId: 'nested' }],
    },
    {
      filename,
      code: 'const Result = Schema.NullOr(CursorPaginatedResponse(Item))',
      errors: [{ messageId: 'nested' }],
    },
  ],
})
