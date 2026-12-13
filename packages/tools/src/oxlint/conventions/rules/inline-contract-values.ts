import { defineRule, type ESTree } from '@oxlint/plugins'

import { memberPath } from './member-path.ts'
import { isModuleSource } from './path.ts'

const simpleSchema = (value: ESTree.Expression) => {
  if (value.type !== 'CallExpression') {
    return false
  }

  const [argument] = value.arguments
  const name = memberPath(value.callee)

  if (name === 'Schema.Int.check') {
    return (
      value.arguments.length === 1 &&
      argument?.type === 'CallExpression' &&
      memberPath(argument.callee) === 'Schema.isBetween'
    )
  }

  if (name === 'Schema.Struct') {
    return (
      argument?.type === 'ObjectExpression' &&
      argument.properties.every(
        field => field.type === 'Property' && field.value.type === 'Identifier',
      )
    )
  }

  return (
    (name === 'Schema.NullOr' || name === 'Schema.optional') &&
    (argument?.type === 'Identifier' || argument?.type === 'MemberExpression')
  )
}

export const inlineContractValuesRule = defineRule({
  meta: {
    type: 'suggestion',
    docs: { description: 'Inline one-use contract fields and endpoint error lists.' },
    schema: [],
    messages: {
      inline: 'Inline {{name}} at its only use. Keep shared or domain-specific schemas named.',
    },
  },
  create(context) {
    if (!isModuleSource(context.filename, 'api-contracts')) {
      return {}
    }

    return {
      VariableDeclarator(node) {
        if (
          node.id.type !== 'Identifier' ||
          !node.init ||
          node.parent.type !== 'VariableDeclaration' ||
          node.parent.kind !== 'const' ||
          node.parent.parent.type !== 'Program'
        ) {
          return
        }

        const init = node.init.type === 'TSAsExpression' ? node.init.expression : node.init

        if (init.type !== 'ArrayExpression' && !simpleSchema(init)) {
          return
        }

        const [variable] = context.sourceCode.getDeclaredVariables(node)
        const reads = variable?.references.filter(ref => ref.isRead())

        if (reads?.length !== 1) {
          return
        }

        const use = reads[0]?.identifier.parent

        if (use?.type !== 'Property' && use?.type !== 'CallExpression') {
          return
        }

        if (
          init.type === 'ArrayExpression' &&
          (use.type !== 'Property' || use.key.type !== 'Identifier' || use.key.name !== 'error')
        ) {
          return
        }

        context.report({ node, messageId: 'inline', data: { name: node.id.name } })
      },
    }
  },
})
