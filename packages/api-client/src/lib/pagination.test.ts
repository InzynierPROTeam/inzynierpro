import { Api } from '@inzpro/api-contracts/api'
import {
  CursorPaginatedResponse,
  OffsetPaginatedResponse,
} from '@inzpro/api-contracts/utils/pagination'
import { Schema, SchemaAST } from 'effect'
import { constVoid } from 'effect/Function'
import { HttpApi } from 'effect/http-api'
import { expect, test } from 'vitest'

const fields = (ast: SchemaAST.AST) => (SchemaAST.isObjects(ast) ? ast.propertySignatures : [])
const cursorMeta = CursorPaginatedResponse(Schema.Unknown).fields.meta
const offsetMeta = OffsetPaginatedResponse(Schema.Unknown).fields.meta

test('paginated endpoints return one data array and the matching pagination metadata', () => {
  let checked = 0
  HttpApi.reflect(Api, {
    onGroup: constVoid,
    onEndpoint: ({ endpoint }) => {
      if (!endpoint.query) {
        return
      }

      const query = fields(endpoint.query.ast).map(field => field.name)

      if (!query.includes('limit') || (!query.includes('cursor') && !query.includes('page'))) {
        return
      }

      const meta = query.includes('page') ? offsetMeta : cursorMeta
      expect(endpoint.success.size, endpoint.name).toBeGreaterThan(0)

      for (const response of endpoint.success) {
        const result = fields(response.ast)
        expect(new Set(result.map(field => field.name)), endpoint.name).toEqual(
          new Set(['data', 'meta']),
        )
        expect(result.find(field => field.name === 'data')?.type._tag, endpoint.name).toBe('Arrays')
        const metadata = result.find(field => field.name === 'meta')
        expect(
          metadata && new Set(fields(metadata.type).map(field => field.name)),
          endpoint.name,
        ).toEqual(new Set(Object.keys(meta.fields)))
      }

      checked++
    },
  })
  expect(checked).toBeGreaterThan(0)
})
