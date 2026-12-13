import { defineRule, type ESTree } from '@oxlint/plugins'
import { Predicate } from 'effect'

const polishLetter = /[ąćęłńóśźż]/i
const properNames = /InżynierPRO/gi
const testFunctions = new Set(['describe', 'it', 'test'])

const isPolish = (text: string) => polishLetter.test(text.replace(properNames, ''))

const calleeRoot = (callee: ESTree.Expression): string | undefined => {
  if (callee.type === 'Identifier') {
    return callee.name
  }

  if (callee.type === 'MemberExpression') {
    return calleeRoot(callee.object)
  }

  return callee.type === 'CallExpression' ? calleeRoot(callee.callee) : undefined
}

export const englishIdentifiersRule = defineRule({
  meta: {
    type: 'problem',
    docs: { description: 'Write identifiers and test descriptions in English.' },
    schema: [],
    messages: {
      identifier: 'Name `{{name}}` in English; Polish belongs in text shown to people.',
      title: 'Describe the behaviour in English; Polish belongs in text shown to people.',
    },
  },
  create(context) {
    return {
      Identifier(node) {
        if (isPolish(node.name)) {
          context.report({ node, messageId: 'identifier', data: { name: node.name } })
        }
      },
      CallExpression(node) {
        const [title] = node.arguments

        if (
          testFunctions.has(calleeRoot(node.callee) ?? '') &&
          title?.type === 'Literal' &&
          Predicate.isString(title.value) &&
          isPolish(title.value)
        ) {
          context.report({ node: title, messageId: 'title' })
        }
      },
    }
  },
})
