import { defineRule, type ESTree } from '@oxlint/plugins'

import { memberPath } from './member-path.ts'

const validationModule = /(^|\/)validation(\.js)?$/

const schemaName = (node: ESTree.Node): string | undefined => {
  if (node.type === 'Identifier') {
    return node.name
  }

  if (node.type !== 'CallExpression') {
    return
  }

  const argument = node.arguments[0]

  if (memberPath(node.callee) === 'Schema.toType' && argument) {
    return schemaName(argument)
  }

  return schemaName(node.callee)
}

export const formSchemaLocationRule = defineRule({
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      location:
        "Define this form's schema in the file that calls useForm. A validation module holds URL schemas and field schemas composed into that struct.",
    },
  },
  create(context) {
    const imported = new Set<string>()
    let insideValidators = 0

    return {
      Program() {
        imported.clear()
        insideValidators = 0
      },
      ImportDeclaration(node) {
        if (validationModule.test(node.source.value)) {
          node.specifiers.forEach(specifier => imported.add(specifier.local.name))
        }
      },
      'Property[key.name="validators"]'() {
        insideValidators += 1
      },
      'Property[key.name="validators"]:exit'() {
        insideValidators -= 1
      },
      CallExpression(node) {
        const schema = node.arguments[0]

        if (
          insideValidators > 0 &&
          memberPath(node.callee) === 'Schema.toStandardSchemaV1' &&
          schema &&
          imported.has(schemaName(schema) ?? '')
        ) {
          context.report({ node: schema, messageId: 'location' })
        }
      },
    }
  },
})
