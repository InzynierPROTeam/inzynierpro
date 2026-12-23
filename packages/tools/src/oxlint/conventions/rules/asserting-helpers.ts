import { existsSync, readFileSync } from 'node:fs'

import { parseSync, type Statement } from 'oxc-parser'

import { importedFile } from './imported-file.ts'

const assertionText = /\b(?:expect|assert)[A-Za-z]*\s*[(.<]|\bfrom '@effect\/vitest\/utils'/
const local = /^(?:\.|~backend\/)/

const declarationNames = (statement: Statement): ReadonlyArray<string> => {
  const declaration =
    statement.type === 'ExportNamedDeclaration' ? statement.declaration : statement

  if (declaration?.type === 'VariableDeclaration') {
    return declaration.declarations.flatMap(({ id }) => (id.type === 'Identifier' ? [id.name] : []))
  }

  return (declaration?.type === 'FunctionDeclaration' ||
    declaration?.type === 'ClassDeclaration') &&
    declaration.id !== null
    ? [declaration.id.name]
    : []
}

export const assertingHelpers = (
  file: string,
  code: string,
  seen = new Set([file]),
): ReadonlySet<string> => {
  const { program } = parseSync(file, code)
  const helpers = new Set<string>()

  for (const statement of program.body) {
    if (statement.type !== 'ImportDeclaration' || !local.test(statement.source.value)) {
      continue
    }

    const next = importedFile(file, statement.source.value)

    if (!next.endsWith('.ts') || seen.has(next) || !existsSync(next)) {
      continue
    }

    seen.add(next)

    const exported = assertingHelpers(next, readFileSync(next, 'utf8'), seen)

    for (const specifier of statement.specifiers) {
      const name =
        specifier.type === 'ImportSpecifier' && specifier.imported.type === 'Identifier'
          ? specifier.imported.name
          : undefined

      if (name === undefined ? exported.size > 0 : exported.has(name)) {
        helpers.add(specifier.local.name)
      }
    }
  }

  const declarations = program.body.flatMap(statement => {
    const text = code.slice(statement.start, statement.end)

    return declarationNames(statement).map(name => ({ name, text }))
  })

  const asserts = (text: string) =>
    assertionText.test(text) ||
    [...helpers].some(helper => new RegExp(`\\b${helper}\\b`).test(text))

  let found = true

  while (found) {
    found = false

    for (const { name, text } of declarations) {
      if (!helpers.has(name) && asserts(text)) {
        helpers.add(name)
        found = true
      }
    }
  }

  return helpers
}
