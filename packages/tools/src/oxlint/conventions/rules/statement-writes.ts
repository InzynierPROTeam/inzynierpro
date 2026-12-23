import { defineRule, type ESTree } from '@oxlint/plugins'

import { sqlRuntimeSource } from '../../backend-source.ts'
import { normalizedPath } from './path.ts'
import { isSqlTag } from './sql-tag.ts'

const statementsFile =
  /\/packages\/backend\/src\/(?:modules|workflows)\/[^/]+\/infrastructure\/(?:[^/]+\/)*[A-Z][A-Za-z0-9]*Statements\.ts$/

const rowLock = /\bFOR\s+(?:NO\s+KEY\s+)?UPDATE\b/g
const writes = /\bINSERT\s+INTO\b|\bUPDATE\s+[?\w]/
const insert = /\bINSERT\s+INTO\b/

const clause =
  /\b(INSERT\s+INTO|DO\s+UPDATE\s+SET|ON\s+CONFLICT|UPDATE|SET|VALUES|SELECT|FROM|WHERE|JOIN|ON|RETURNING|GROUP\s+BY|ORDER\s+BY|HAVING)\b/

const writtenClause = /^(?:SET|VALUES|DO\s+UPDATE\s+SET)$/
const quotedLiteral = /'[^']*'/
const domainPackage = /^@inzpro\/domain\//
const domainValue = /^[a-z]/
const comparedWith = /(?:=|<>|!=|\bIN\s*\()\s*$/
const insertTarget = /\bINSERT\s+INTO\s*$/
const historyTable = /(?:Events|Changes)$|^staffActivity$/
const historyName = /^add\w*(?:Event|Change|Activity)$/

const writtenParts = (text: string) => {
  const parts = text.split(clause)

  return parts.filter((_part, index) => {
    const keyword = parts[index - 1]

    if (index % 2 !== 0 || keyword === undefined) {
      return false
    }

    return writtenClause.test(keyword) || (keyword === 'SELECT' && insert.test(text))
  })
}

const marker = (index: number) => `?${index}?`
const markers = /\?(\d+)\?/g

const writtenExpressions = (part: string) =>
  [...part.matchAll(markers)].flatMap(match =>
    comparedWith.test(part.slice(0, match.index)) ? [] : [Number(match[1])],
  )

const statementName = (node: ESTree.Node): string | undefined => {
  for (let current = node.parent; current; current = current.parent) {
    if (current.type === 'Property' && current.value.type === 'CallExpression') {
      return current.key.type === 'Identifier' ? current.key.name : undefined
    }
  }

  return undefined
}

export const statementWritesRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description:
        'Write only values the caller passes, and name history appends so that repository adapters cannot hide them.',
    },
    schema: [],
    messages: {
      literal:
        'Do not write a literal. Add the value to the request so the application chooses the typed domain value.',
      constant:
        'Do not write `{{name}}` here. Add the value to the request so the application chooses it.',
      history:
        'Name a statement that appends to a history table add…Event, add…Change or add…Activity.',
    },
  },
  create(context) {
    if (
      !statementsFile.test(normalizedPath(context.filename)) &&
      sqlRuntimeSource(context.filename)?.name.endsWith('Statements') !== true
    ) {
      return {}
    }

    const domainValues = new Set<string>()

    return {
      ImportSpecifier(node) {
        const { parent } = node

        if (
          parent.type === 'ImportDeclaration' &&
          domainPackage.test(parent.source.value) &&
          domainValue.test(node.local.name)
        ) {
          domainValues.add(node.local.name)
        }
      },
      TaggedTemplateExpression(node) {
        if (!isSqlTag(node.tag)) {
          return
        }

        const { quasis, expressions } = node.quasi

        const text = quasis
          .map((quasi, index) =>
            index < expressions.length ? quasi.value.raw + marker(index) : quasi.value.raw,
          )
          .join('')
          .replaceAll(rowLock, '')

        if (!writes.test(text)) {
          return
        }

        const written = writtenParts(text)

        if (written.some(part => quotedLiteral.test(part))) {
          context.report({ node, messageId: 'literal' })
        }

        for (const index of written.flatMap(writtenExpressions)) {
          const expression = expressions[index]

          if (expression?.type === 'Identifier' && domainValues.has(expression.name)) {
            context.report({
              node: expression,
              messageId: 'constant',
              data: { name: expression.name },
            })
          }
        }

        const appendsHistory = expressions.some(
          (expression, index) =>
            insertTarget.test(quasis[index]?.value.raw ?? '') &&
            expression.type === 'Identifier' &&
            historyTable.test(expression.name),
        )

        if (appendsHistory && !historyName.test(statementName(node) ?? '')) {
          context.report({ node, messageId: 'history' })
        }
      },
    }
  },
})
