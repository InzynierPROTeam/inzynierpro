import { defineRule, type ESTree } from '@oxlint/plugins'
import { Predicate } from 'effect'

import { rewrittenBackendSource } from '../../backend-source.ts'

const statement = /^\s*(?:DELETE|TRUNCATE|WITH)\b/i
const truncate = /\bTRUNCATE\b/i
const deletion = /\bDELETE\s+FROM\b/i
const condition = /\bWHERE\b/i

const removesEverything = (text: string) =>
  statement.test(text) && (truncate.test(text) || (deletion.test(text) && !condition.test(text)))

const templateText = (template: ESTree.TemplateLiteral) =>
  template.quasis.map(quasi => quasi.value.raw).join(' ')

const argumentText = (argument: ESTree.Argument | undefined) => {
  if (argument?.type === 'TemplateLiteral') {
    return templateText(argument)
  }

  return argument?.type === 'Literal' && Predicate.isString(argument.value) ? argument.value : ''
}

export const noGlobalCleanupRule = defineRule({
  meta: {
    type: 'problem',
    docs: { description: 'Backend tests share a database and never clear whole tables.' },
    schema: [],
    messages: {
      cleanup:
        'Do not TRUNCATE or DELETE without WHERE: tests run side by side. Create own rows and leave the others.',
    },
  },
  create(context) {
    const source = rewrittenBackendSource(context.filename)

    if (source === undefined || (source.test === undefined && !source.testing)) {
      return {}
    }

    return {
      TaggedTemplateExpression(node) {
        if (removesEverything(templateText(node.quasi))) {
          context.report({ node, messageId: 'cleanup' })
        }
      },
      CallExpression(node) {
        if (
          node.callee.type === 'MemberExpression' &&
          node.callee.property.type === 'Identifier' &&
          node.callee.property.name === 'unsafe' &&
          removesEverything(argumentText(node.arguments[0]))
        ) {
          context.report({ node, messageId: 'cleanup' })
        }
      },
    }
  },
})
