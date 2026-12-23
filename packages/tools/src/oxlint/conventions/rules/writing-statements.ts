import { readFileSync } from 'node:fs'

import { type Expression, type FunctionBody, parseSync, Visitor } from 'oxc-parser'

const writeClause =
  /\b(?:INSERT\s+INTO|DELETE\s+FROM|MERGE\s+INTO|TRUNCATE)\b|\bUPDATE\s+(?:ONLY\s+)?[?\w]/

const rowLock = /\bFOR\s+(?:NO\s+KEY\s+)?UPDATE\b(?:\s+OF\s+\w+)?/g

type Declaration = {
  readonly name: string
  writes: boolean
  readonly references: Set<string>
}

const returnsObject = (body: Expression | FunctionBody): boolean => {
  if (body.type === 'BlockStatement') {
    return body.body.some(
      statement =>
        statement.type === 'ReturnStatement' &&
        statement.argument !== null &&
        returnsObject(statement.argument),
    )
  }

  if (body.type === 'TSSatisfiesExpression' || body.type === 'TSAsExpression') {
    return returnsObject(body.expression)
  }

  return body.type === 'ObjectExpression'
}

const isFactory = (init: Expression | null) =>
  init?.type === 'ArrowFunctionExpression' && returnsObject(init.body)

const declarationsIn = (file: string) => {
  const { program } = parseSync(file, readFileSync(file, 'utf8'), { preserveParens: false })
  const declarations: Array<Declaration> = []
  const open: Array<Declaration | undefined> = []
  const names = new Set<number>()

  const enter = (name: string | undefined) => {
    const declaration =
      name === undefined ? undefined : { name, writes: false, references: new Set<string>() }

    if (declaration !== undefined) {
      declarations.push(declaration)
    }

    open.push(declaration)
  }

  const leave = () => {
    open.pop()
  }

  new Visitor({
    VariableDeclarator(node) {
      enter(node.id.type === 'Identifier' && !isFactory(node.init) ? node.id.name : undefined)
    },
    'VariableDeclarator:exit': leave,
    Property(node) {
      if (!node.computed && !node.shorthand) {
        names.add(node.key.start)
      }

      enter(node.key.type === 'Identifier' ? node.key.name : undefined)
    },
    'Property:exit': leave,
    FunctionDeclaration(node) {
      enter(node.id?.name)
    },
    'FunctionDeclaration:exit': leave,
    MemberExpression(node) {
      if (!node.computed) {
        names.add(node.property.start)
      }
    },
    TemplateLiteral(node) {
      const text = node.quasis.map(quasi => quasi.value.raw).join('?')

      if (writeClause.test(text.replaceAll(rowLock, ''))) {
        for (const declaration of open) {
          if (declaration !== undefined) {
            declaration.writes = true
          }
        }
      }
    },
    Identifier(node) {
      if (!names.has(node.start)) {
        for (const declaration of open) {
          declaration?.references.add(node.name)
        }
      }
    },
  }).visit(program)

  return declarations
}

export const writingNames = (file: string): ReadonlySet<string> => {
  const declarations = declarationsIn(file)
  const writing = new Set(declarations.filter(({ writes }) => writes).map(({ name }) => name))
  let found = writing.size

  do {
    found = writing.size

    for (const { name, references } of declarations) {
      if ([...references].some(reference => reference !== name && writing.has(reference))) {
        writing.add(name)
      }
    }
  } while (writing.size > found)

  return writing
}
