import { existsSync, readFileSync } from 'node:fs'

import { Predicate } from 'effect'
import { parseSync, type Program, Visitor } from 'oxc-parser'

import { importedFile } from './imported-file.ts'
import { valueImports } from './write-dependencies.ts'

const writeClause =
  /\b(?:INSERT\s+INTO|DELETE\s+FROM|MERGE\s+INTO|TRUNCATE)\b|\bUPDATE\s+(?:ONLY\s+)?[?\w"]/i

const rowLock = /\bFOR\s+(?:NO\s+KEY\s+)?UPDATE\b/gi

const localImport = /^(?:\.|~backend\/)/

const writesSql = (program: Program) => {
  let writes = false

  const check = (text: string) => {
    writes ||= writeClause.test(text.replaceAll(rowLock, ''))
  }

  new Visitor({
    TemplateLiteral(node) {
      check(node.quasis.map(quasi => quasi.value.raw).join('?'))
    },
    Literal(node) {
      if (Predicate.isString(node.value)) {
        check(node.value)
      }
    },
  }).visit(program)

  return writes
}

export const sqlWriteChain = (
  file: string,
  code: string,
  seen = new Set([file]),
): ReadonlyArray<string> | undefined => {
  const { program } = parseSync(file, code)

  if (writesSql(program)) {
    return []
  }

  for (const source of valueImports(program).keys()) {
    const next = localImport.test(source) ? importedFile(file, source) : ''

    if (next.endsWith('.ts') && !seen.has(next) && existsSync(next)) {
      seen.add(next)

      const chain = sqlWriteChain(next, readFileSync(next, 'utf8'), seen)

      if (chain) {
        return [source, ...chain]
      }
    }
  }
}
