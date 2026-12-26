import { defineRule, type ESTree } from '@oxlint/plugins'

const builtFromSchema = (node: ESTree.Node): boolean => {
  if (node.type === 'CallExpression') {
    return builtFromSchema(node.callee)
  }

  if (node.type === 'MemberExpression') {
    return builtFromSchema(node.object)
  }

  return node.type === 'Identifier' && node.name === 'Schema'
}

type TypeDeclaration = ESTree.TSTypeAliasDeclaration | ESTree.TSInterfaceDeclaration

export const schemaDerivedTypesRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description: 'Derive the type of a schema from the schema instead of writing it again.',
    },
    schema: [],
    messages: {
      derived:
        'Write `type {{name}} = typeof {{name}}.Type`, so the type cannot drift from the schema.',
    },
  },
  create(context) {
    return {
      'Program:exit'(program: ESTree.Program) {
        const schemas = new Set<string>()
        const types: Array<TypeDeclaration> = []

        for (const statement of program.body) {
          const declaration =
            statement.type === 'ExportNamedDeclaration' ? statement.declaration : statement

          if (declaration?.type === 'VariableDeclaration') {
            for (const { id, init } of declaration.declarations) {
              if (id.type === 'Identifier' && !id.typeAnnotation && init && builtFromSchema(init)) {
                schemas.add(id.name)
              }
            }
          } else if (
            declaration?.type === 'TSTypeAliasDeclaration' ||
            declaration?.type === 'TSInterfaceDeclaration'
          ) {
            types.push(declaration)
          }
        }

        for (const node of types) {
          const { name } = node.id

          const derived = new RegExp(`typeof ${name}(?![\\w$])`)

          if (schemas.has(name) && !derived.test(context.sourceCode.getText(node))) {
            context.report({ node, messageId: 'derived', data: { name } })
          }
        }
      },
    }
  },
})
