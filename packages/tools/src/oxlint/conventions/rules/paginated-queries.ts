import { defineRule, type ESTree } from '@oxlint/plugins'

import { memberPath } from './member-path.ts'
import { normalizedPath } from './path.ts'
import { isSqlTag } from './sql-tag.ts'

const backendFile = /\/packages\/backend\/src\/(?!.*\.test\.ts$)/
const moduleSource = /\/packages\/backend\/src\/(?:modules|workflows)\//
const testingFolder = /\/(?:modules|workflows)\/[^/]+\/testing\//
const statementsFile = /\/infrastructure\/(?:[^/]+\/)*[A-Z][A-Za-z0-9]*Statements\.ts$/

const paginationHelpers = new Set(['cursorQuery', 'offsetQuery'])
const paginatedName = /^paginate(?:[A-Z]|$)/
const cursorInternals = new Set(['decodeCursor', 'encodeCursor', 'makeCursorPage'])
const interpolatedOffset = /\bOFFSET\s+\?/

const propertyName = (node: ESTree.Node) => (node.type === 'Identifier' ? node.name : undefined)

const isDataMapOf = (value: ESTree.Node, pages: ReadonlySet<string>) => {
  if (value.type !== 'CallExpression' || value.callee.type !== 'MemberExpression') {
    return false
  }

  const path = memberPath(value.callee)

  return path !== undefined && [...pages].some(page => path === `${page}.data.map`)
}

export const paginatedQueriesRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description:
        'Declare every paginated query with cursorQuery or offsetQuery and map its pages with mapCursorPage or mapOffsetPage.',
    },
    schema: [],
    messages: {
      offset: 'Declare offset pages with offsetQuery, which adds LIMIT, OFFSET and the total.',
      helper: 'Declare `{{name}}` with cursorQuery or offsetQuery.',
      name: 'Name a paginated query paginate<Subject>.',
      internals: 'cursorQuery writes and reads cursors. Do not assemble a cursor page in a module.',
      mapping: 'Map the items of a page with mapCursorPage or mapOffsetPage.',
    },
  },
  create(context) {
    const filename = normalizedPath(context.filename)

    if (!backendFile.test(filename)) {
      return {}
    }

    const inModule = moduleSource.test(filename)
    const inStatements = statementsFile.test(filename)
    const pagesInMemory = testingFolder.test(filename)

    return {
      TaggedTemplateExpression(node) {
        const text = node.quasi.quasis.map(quasi => quasi.value.raw).join('?')

        if (inStatements && isSqlTag(node.tag) && interpolatedOffset.test(text)) {
          context.report({ node, messageId: 'offset' })
        }
      },
      Property(node) {
        const name = propertyName(node.key)

        if (!inStatements || name === undefined) {
          return
        }

        const helper =
          node.value.type === 'CallExpression' ? propertyName(node.value.callee) : undefined

        const usesHelper = helper !== undefined && paginationHelpers.has(helper)

        if (paginatedName.test(name) && !usesHelper) {
          context.report({ node, messageId: 'helper', data: { name } })
        }

        if (usesHelper && !paginatedName.test(name)) {
          context.report({ node, messageId: 'name' })
        }
      },
      ImportSpecifier(node) {
        const imported = propertyName(node.imported)

        if (inModule && !pagesInMemory && imported !== undefined && cursorInternals.has(imported)) {
          context.report({ node, messageId: 'internals' })
        }
      },
      ObjectExpression(node) {
        if (!inModule) {
          return
        }

        const spread = new Set(
          node.properties.flatMap(property =>
            property.type === 'SpreadElement' ? (memberPath(property.argument) ?? []) : [],
          ),
        )

        for (const property of node.properties) {
          if (
            property.type === 'Property' &&
            propertyName(property.key) === 'data' &&
            isDataMapOf(property.value, spread)
          ) {
            context.report({ node: property, messageId: 'mapping' })
          }
        }
      },
    }
  },
})
