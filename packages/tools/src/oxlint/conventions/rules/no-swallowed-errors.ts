import { defineRule, type ESTree } from '@oxlint/plugins'

import { productionBackendSource } from '../../backend-source.ts'

const discarding = new Set(['ignore', 'ignoreCause', 'orElseSucceed'])
const catchAll = new Set(['catch', 'catchCause'])
const constants = new Set(['void', 'succeed', 'succeedNone', 'succeedSome'])

const effectMember = (node: ESTree.Node) =>
  node.type === 'MemberExpression' &&
  node.object.type === 'Identifier' &&
  node.object.name === 'Effect' &&
  node.property.type === 'Identifier'
    ? node.property.name
    : undefined

const isConstant = (node: ESTree.Node): boolean => {
  const member = effectMember(node.type === 'CallExpression' ? node.callee : node)

  return member !== undefined && constants.has(member)
}

const returned = (body: ESTree.Node) => {
  if (body.type !== 'BlockStatement') {
    return body
  }

  const [statement] = body.body

  return body.body.length === 1 && statement?.type === 'ReturnStatement'
    ? statement.argument
    : undefined
}

const discards = (handler: ESTree.Node) => {
  if (handler.type !== 'ArrowFunctionExpression' && handler.type !== 'FunctionExpression') {
    return effectMember(handler) === 'succeed'
  }

  const result = handler.body === null ? undefined : returned(handler.body)

  return result !== undefined && result !== null && isConstant(result)
}

export const noSwallowedErrorsRule = defineRule({
  meta: {
    type: 'problem',
    docs: { description: 'A failure is handled by name, or reported before it is replaced.' },
    schema: [],
    messages: {
      swallowed:
        'This drops every failure. Handle the expected ones with Effect.catchTag or Effect.catchIf, or log the cause first.',
    },
  },
  create(context) {
    if (productionBackendSource(context.filename) === undefined) {
      return {}
    }

    return {
      MemberExpression(node) {
        const member = effectMember(node)

        if (member !== undefined && discarding.has(member)) {
          context.report({ node, messageId: 'swallowed' })
        }
      },
      CallExpression(node) {
        const member = effectMember(node.callee)
        const handler = node.arguments.at(-1)

        if (member === undefined || !catchAll.has(member) || handler === undefined) {
          return
        }

        if (handler.type !== 'SpreadElement' && discards(handler)) {
          context.report({ node, messageId: 'swallowed' })
        }
      },
    }
  },
})
