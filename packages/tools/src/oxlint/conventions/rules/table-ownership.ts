import { defineRule, type ESTree } from '@oxlint/plugins'

import {
  crossOwnerReads,
  crossOwnerWrites,
  type CrossOwnerRead,
  type CrossOwnerWrite,
} from '../../architecture-policy.ts'
import { importedBackendPath, importVisitor, rewrittenBackendSource } from '../../backend-source.ts'

const tablePath = /^database\/tables\/([^/]+)\.ts$/

const writeTarget =
  /\b(?:INSERT\s+INTO|UPDATE(?:\s+ONLY)?|DELETE\s+FROM(?:\s+ONLY)?|MERGE\s+INTO|TRUNCATE(?:\s+TABLE)?)\s*$/i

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

      const imports = importVisitor((node, specifier) => {
        const table = tablePath.exec(importedBackendPath(context.filename, specifier) ?? '')?.[1]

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
        TemplateLiteral(node) {
          const { quasis, expressions } = node

          for (const [index, expression] of expressions.entries()) {
            if (expression.type !== 'Identifier') {
              continue
            }

            const table = foreign.get(expression.name)
            const column = writable.get(expression.name)

            const excepted =
              column !== undefined && setsOnlyColumn(node, index, expression.name, column)

            if (
              table !== undefined &&
              !excepted &&
              writeTarget.test(quasis[index]?.value.raw ?? '')
            ) {
              context.report({ node: expression, messageId: 'write', data: { table } })
            }
          }
        },
      }
    },
  })

export const tableOwnershipRule = createTableOwnershipRule(crossOwnerReads, crossOwnerWrites)
