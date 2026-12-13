import { RuleTester } from 'oxlint/plugins-dev'

import { requestSchemasRule } from './request-schemas.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const filename = '/repo/packages/api-contracts/src/modules/study/api.ts'
const factory = "import { HttpApiEndpoint } from 'effect/http-api';"

tester.run('conventions/request-schemas', requestSchemasRule, {
  valid: [
    {
      filename,
      code: `import { CursorPagination } from '~api-contracts/utils/pagination.js'
        export const Query = Schema.Struct({ ...CursorPagination.fields, filter: Schema.String })`,
    },
    {
      filename,
      code: `${factory} import { CursorPagination as Page } from '~api-contracts/utils/pagination.js'
        HttpApiEndpoint.get('List', '/', { query: Page })`,
    },
    {
      filename,
      code: `${factory} import { OffsetPagination } from '~api-contracts/utils/pagination.js'
        HttpApiEndpoint.get('List', '/', { query: OffsetPagination })`,
    },
    {
      filename: filename.replace('api.ts', 'endpoints/quiz.ts'),
      code: `${factory} import { Body } from '../requests/quiz/answer.js'
        const endpoint = HttpApiEndpoint.post('Save', '/', { payload: Body })`,
    },

    {
      filename,
      code: `${factory} import { DocumentsQuery } from './requests.js'
        const endpoint = HttpApiEndpoint.get('Get', '/', { query: DocumentsQuery })`,
    },
    {
      filename,
      code: `${factory} const endpoint = HttpApiEndpoint.get('Get', '/', { success: Response })`,
    },
    {
      filename: filename.replace('api.ts', 'requests.ts'),
      code: 'export const DocumentsQuery = Schema.Struct({ limit: Schema.Int })',
    },
    { filename, code: 'const unrelated = other.get({ payload: Schema.String })' },
    {
      filename,
      code: "import { HttpApiEndpoint as Endpoint } from 'effect/http-api'; import { Body as Request } from '~api-contracts/modules/study/requests.js'; const endpoint = Endpoint.post('Save', '/', { payload: Request })",
    },
  ],
  invalid: [
    {
      filename,
      code: `import { OffsetPagination } from '~api-contracts/utils/pagination.js'
        export const Query = Schema.Struct(OffsetPagination.fields)`,
      errors: [{ messageId: 'alias' }],
    },
    {
      filename,
      code: `import { CursorPagination } from '~api-contracts/utils/pagination.js'
        export const Query = Schema.Struct({ ...CursorPagination.fields })`,
      errors: [{ messageId: 'alias' }],
    },
    {
      filename: filename.replace('api.ts', 'requests.ts'),
      code: `import { OffsetPagination } from '~api-contracts/utils/pagination.js'
        export const WorkPageQuery = OffsetPagination`,
      errors: [{ messageId: 'alias' }],
    },
    {
      filename,
      code: `${factory} import { OffsetPagination } from '~api-contracts/utils/pagination.js'
        HttpApiEndpoint.post('Save', '/', { payload: OffsetPagination })`,
      errors: [{ messageId: 'misplaced' }],
    },
    {
      filename,
      code: `${factory} import { CursorPaginationMeta } from '~api-contracts/utils/pagination.js'
        HttpApiEndpoint.get('List', '/', { query: CursorPaginationMeta })`,
      errors: [{ messageId: 'misplaced' }],
    },
    {
      filename,
      code: `${factory} import { OffsetPagination } from './other.js'
        HttpApiEndpoint.get('List', '/', { query: OffsetPagination })`,
      errors: [{ messageId: 'misplaced' }],
    },
    {
      filename: filename.replace('api.ts', 'endpoints/quiz.ts'),
      code: `${factory} const endpoint = HttpApiEndpoint.post('Save', '/', { payload: Schema.String })`,
      errors: [{ messageId: 'misplaced' }],
    },

    {
      filename,
      code: `${factory} const endpoint = HttpApiEndpoint.post('Save', '/', {
          payload: Schema.Struct({ pathId: Uuid }),
        })`,
      errors: [{ messageId: 'misplaced' }],
    },
    {
      filename,
      code: `${factory} import { Body } from '@inzpro/domain/body'
        const endpoint = HttpApiEndpoint.post('Save', '/', { payload: Body })`,
      errors: [{ messageId: 'misplaced' }],
    },
    {
      filename,
      code: `${factory} const Params = Schema.Struct({ id: Uuid })
        const endpoint = HttpApiEndpoint.get('Get', '/', { params: Params })`,
      errors: [{ messageId: 'misplaced' }],
    },
  ],
})
