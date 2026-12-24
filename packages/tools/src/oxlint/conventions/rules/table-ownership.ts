import { defineRule, type ESTree } from '@oxlint/plugins'

import {
  crossOwnerReads,
  crossOwnerWrites,
  type CrossOwnerRead,
  type CrossOwnerWrite,
} from '../../architecture-policy.ts'
import { importedBackendPath, importVisitor, rewrittenBackendSource } from '../../backend-source.ts'
import { memberPath } from './member-path.ts'
import { constantTexts, isSqlTag, rawFragments } from './sql-tag.ts'

const tablePath = /^database\/tables\/([^/]+)\.ts$/

const writeClause = /\b(INSERT\s+INTO|DELETE\s+FROM|MERGE\s+INTO|UPDATE)\b(?:\s+ONLY\b)?\s*/gi
const truncate = /\bTRUNCATE\b/i
const ignoredText = /"[^"]*"|'(?:[^']|'')*'|--[^\n]*|\/\*[\s\S]*?\*\//g
const rowLock = /\bFOR\s+(?:NO\s+KEY\s+)?UPDATE\b/gi
const interpolated = /^#\{(\d+)\}/
const upsert = /^SET\b/i

const withoutIgnoredText = (text: string) =>
  text.replaceAll(ignoredText, part => {
    if (part.startsWith('"')) {
      return part
    }

    return part.startsWith("'") ? "''" : ' '
  })

const writeTargets = (text: string) => {
  const statement = withoutIgnoredText(text).replaceAll(rowLock, '')

  return [...statement.matchAll(writeClause)].flatMap(match => {
    const rest = statement.slice(match.index + match[0].length)
    const index = interpolated.exec(rest)?.[1]
    const conflictUpdate = match[1]?.toUpperCase() === 'UPDATE' && upsert.test(rest)

    return conflictUpdate ? [] : [index === undefined ? undefined : Number(index)]
  })
}

const updateTarget = /\bUPDATE\s*$/i
const setClause = /^\s*SET\s*$/i
const assigned = /^\s*=\s*$/
const condition = /^\s*WHERE\b/i

const isColumnName = (node: ESTree.Expression | undefined, table: string, column: string) => {
  if (node?.type !== 'CallExpression' || node.arguments.length !== 1) {
    return false
  }

  const [argument] = node.arguments

  return (
    argument?.type === 'MemberExpression' &&
    argument.object.type === 'Identifier' &&
    argument.object.name === table &&
    argument.property.type === 'Identifier' &&
    argument.property.name === column
  )
}

const setsOnlyColumn = (
  { quasis, expressions }: ESTree.TemplateLiteral,
  index: number,
  table: string,
  column: string,
) => {
  const [update = '', set = '', assignment = '', rest = ''] = quasis
    .slice(index)
    .map(quasi => quasi.value.raw)

  const [, columnName] = expressions.slice(index)

  return (
    updateTarget.test(update) &&
    setClause.test(set) &&
    isColumnName(columnName, table, column) &&
    assigned.test(assignment) &&
    condition.test(rest)
  )
}

export const createTableOwnershipRule = (
  reads: ReadonlyArray<CrossOwnerRead>,
  writes: ReadonlyArray<CrossOwnerWrite> = [],
) =>
  defineRule({
    meta: {
      type: 'problem',
      docs: { description: 'Let a module reach only the tables it owns.' },
      schema: [],
      messages: {
        named:
          'Name the table a statement writes as `${table}` from database/tables. A name in the SQL text or through sql() escapes the ownership check.',
        truncate: 'Production code does not TRUNCATE.',
        write:
          'Only {{table}} writes its own tables. A column another module writes is listed in crossOwnerWrites.',
        owner:
          'The tables of {{table}} belong to it. Ask {{table}} through its public.ts, or list this read model in crossOwnerReads with its reason.',
      },
    },
    create(context) {
      const source = rewrittenBackendSource(context.filename)

      if (source === undefined || source.test !== undefined || source.testing) {
        return {}
      }

      const { unit, path } = source
      const runtime = unit.kind === 'area' && unit.name === 'runtime'

      if (unit.kind !== 'module' && unit.kind !== 'workflow' && !runtime) {
        return {}
      }

      const owner = runtime ? path.split('/')[1] : unit.name
      const listed = reads.find(read => read.reader === path)?.owners ?? []
      const exceptions = writes.filter(write => write.writer === path)

      const foreign = new Map<string, string>()
      const writable = new Map<string, string>()

      const tables = new Map<string, string>()

      const tableOf = (node: ESTree.Node | null | undefined): string | undefined => {
        if (node?.type === 'Identifier') {
          return tables.get(node.name)
        }

        return node?.type === 'CallExpression' &&
          node.callee.type === 'MemberExpression' &&
          node.callee.property.type === 'Identifier' &&
          node.callee.property.name === 'as'
          ? tableOf(node.callee.object)
          : undefined
      }

      const imports = importVisitor((node, specifier) => {
        const table = tablePath.exec(importedBackendPath(context.filename, specifier) ?? '')?.[1]

        if (table !== undefined && node.type === 'ImportDeclaration') {
          for (const { local } of node.specifiers) {
            tables.set(local.name, local.name)
          }
        }

        if (table === undefined || table === owner) {
          return
        }

        const read = listed.includes(table)
        const written = exceptions.filter(exception => exception.owner === table)

        if (!read && written.length === 0) {
          context.report({ node, messageId: 'owner', data: { table } })
        } else if (node.type === 'ImportDeclaration') {
          for (const imported of node.specifiers) {
            const name = imported.local.name
            const exception = written.find(write => write.table === name)

            if (exception !== undefined) {
              writable.set(name, exception.column)
              foreign.set(name, table)
            } else if (read) {
              foreign.set(name, table)
            } else {
              context.report({ node: imported, messageId: 'owner', data: { table } })
            }
          }
        }
      })

      return {
        ...imports,
        VariableDeclarator({ id, init }) {
          const table = tableOf(init)

          if (table !== undefined && id.type === 'Identifier') {
            tables.set(id.name, table)
          }
        },
        CallExpression(node) {
          const [argument] = node.arguments

          if (!rawFragments.has(memberPath(node.callee) ?? '') || argument === undefined) {
            return
          }

          for (const text of constantTexts(argument) ?? []) {
            if (truncate.test(withoutIgnoredText(text))) {
              context.report({ node, messageId: 'truncate' })
            } else if (writeTargets(text).length > 0) {
              context.report({ node, messageId: 'named' })
            }
          }
        },
        TaggedTemplateExpression({ tag, quasi }) {
          if (!isSqlTag(tag)) {
            return
          }

          const text = quasi.quasis
            .map((part, index) => `${index === 0 ? '' : `#{${index - 1}}`}${part.value.raw}`)
            .join('')

          if (truncate.test(withoutIgnoredText(text))) {
            context.report({ node: quasi, messageId: 'truncate' })

            return
          }

          for (const index of writeTargets(text)) {
            const expression = index === undefined ? undefined : quasi.expressions[index]
            const name = tableOf(expression)

            if (index === undefined || expression === undefined || name === undefined) {
              context.report({ node: expression ?? quasi, messageId: 'named' })

              continue
            }

            const table = foreign.get(name)
            const column = writable.get(name)
            const excepted = column !== undefined && setsOnlyColumn(quasi, index, name, column)

            if (table !== undefined && !excepted) {
              context.report({ node: expression, messageId: 'write', data: { table } })
            }
          }
        },
      }
    },
  })

export const tableOwnershipRule = createTableOwnershipRule(crossOwnerReads, crossOwnerWrites)
