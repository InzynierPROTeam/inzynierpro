import { defineRule } from '@oxlint/plugins'

import { memberPath } from './member-path.ts'
import { isModuleSource } from './path.ts'

const requestParts = new Set(['params', 'query', 'payload', 'headers'])

export const requestSchemasRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description:
        'Keep endpoint request schemas in the module requests.ts or requests/ topic files.',
    },
    schema: [],
    messages: {
      alias:
        'Use {{name}} directly as the endpoint query. Only define a request schema when adding fields.',
      misplaced:
        'Import request schemas from requests.ts or requests/ topic files. A pagination-only query can import CursorPagination or OffsetPagination from ~api-contracts/utils/pagination.js.',
    },
  },
  create(context) {
    if (!isModuleSource(context.filename, 'api-contracts')) {
      return {}
    }

    const requestSchemas = new Set<string>()
    const paginationQueries = new Set<string>()
    const endpointFactories = new Set<string>()

    return {
      ImportDeclaration(node) {
        for (const specifier of node.specifiers) {
          if (
            node.source.value === '~api-contracts/utils/pagination.js' &&
            specifier.type === 'ImportSpecifier' &&
            specifier.imported.type === 'Identifier' &&
            ['CursorPagination', 'OffsetPagination'].includes(specifier.imported.name)
          ) {
            paginationQueries.add(specifier.local.name)
          }

          if (/(^|\/)requests(?:\/[^/]+)*(?:\.js)?$/.test(node.source.value)) {
            requestSchemas.add(specifier.local.name)
          }

          if (
            node.source.value === 'effect/http-api' &&
            specifier.type === 'ImportSpecifier' &&
            specifier.imported.type === 'Identifier' &&
            specifier.imported.name === 'HttpApiEndpoint'
          ) {
            endpointFactories.add(specifier.local.name)
          }
        }
      },
      VariableDeclarator(node) {
        const init = node.init

        const schema =
          init?.type === 'CallExpression' && memberPath(init.callee) === 'Schema.Struct'
            ? init.arguments[0]
            : undefined

        const fields =
          schema?.type === 'ObjectExpression' &&
          schema.properties.length === 1 &&
          schema.properties[0]?.type === 'SpreadElement'
            ? schema.properties[0].argument
            : schema

        const base =
          fields?.type === 'MemberExpression' &&
          fields.property.type === 'Identifier' &&
          fields.property.name === 'fields'
            ? fields.object
            : init

        if (base?.type === 'Identifier' && paginationQueries.has(base.name)) {
          context.report({ node, messageId: 'alias', data: { name: base.name } })
        }
      },
      CallExpression(node) {
        if (
          node.callee.type !== 'MemberExpression' ||
          node.callee.object.type !== 'Identifier' ||
          !endpointFactories.has(node.callee.object.name)
        ) {
          return
        }

        for (const argument of node.arguments) {
          if (argument.type !== 'ObjectExpression') {
            continue
          }

          for (const property of argument.properties) {
            if (
              property.type !== 'Property' ||
              property.key.type !== 'Identifier' ||
              !requestParts.has(property.key.name)
            ) {
              continue
            }

            const schema = property.value.type === 'Identifier' ? property.value.name : undefined

            if (schema && requestSchemas.has(schema)) {
              continue
            }

            if (schema && property.key.name === 'query' && paginationQueries.has(schema)) {
              continue
            }

            context.report({ node: property, messageId: 'misplaced' })
          }
        }
      },
    }
  },
})
