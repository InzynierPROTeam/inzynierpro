import { defineRule, type ESTree } from '@oxlint/plugins'

import { productionBackendSource } from '../../backend-source.ts'
import { effectBindings } from './effect-bindings.ts'

const discarding = new Set(['ignore', 'ignoreCause', 'orElseSucceed'])
const catchAll = new Set(['catch', 'catchCause', 'catchDefect'])
const matching = new Set(['match', 'matchEffect', 'matchCause', 'matchCauseEffect'])
const constants = new Set(['void', 'succeed', 'succeedNone', 'succeedSome'])
const reifying = new Set(['exit', 'option', 'result'])
const reporting = /\blog(?:Trace|Debug|Info|Warning|Error|Fatal)?\b/

type EffectMember = (node: ESTree.Node) => string | undefined

const unpiped = (node: ESTree.Node): ESTree.Node =>
  node.type === 'CallExpression' &&
  node.callee.type === 'MemberExpression' &&
  node.callee.property.type === 'Identifier' &&
  node.callee.property.name === 'pipe'
    ? unpiped(node.callee.object)
    : node

const returned = (body: ESTree.Node) => {
  if (body.type !== 'BlockStatement') {
    return body
  }

  const [statement] = body.body

  return body.body.length === 1 && statement?.type === 'ReturnStatement'
    ? statement.argument
    : undefined
}

const isEmptyValue = (node: ESTree.Node) =>
  node.type === 'Literal' ||
  (node.type === 'Identifier' && node.name === 'undefined') ||
  (node.type === 'ArrayExpression' && node.elements.length === 0) ||
  (node.type === 'ObjectExpression' && node.properties.length === 0)

const isEmptyBody = (handler: ESTree.Node) => {
  if (handler.type !== 'ArrowFunctionExpression' && handler.type !== 'FunctionExpression') {
    return false
  }

  if (handler.body === null) {
    return false
  }

  if (handler.body.type !== 'BlockStatement') {
    return isEmptyValue(handler.body)
  }

  const [statement, ...others] = handler.body.body

  return (
    statement === undefined ||
    (others.length === 0 &&
      statement.type === 'ReturnStatement' &&
      (statement.argument === null || isEmptyValue(statement.argument)))
  )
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

    const effect = effectBindings()
    const effectMember: EffectMember = effect.member

    const handled = (handler: ESTree.Node) => {
      if (handler.type !== 'ArrowFunctionExpression' && handler.type !== 'FunctionExpression') {
        return undefined
      }

      const result = handler.body === null ? undefined : returned(handler.body)

      return result === null ? undefined : result
    }

    const isConstantEffect = (node: ESTree.Node) => {
      const source = unpiped(node)
      const member = effectMember(source.type === 'CallExpression' ? source.callee : source)

      const program =
        source.type === 'CallExpression' && (member === 'sync' || member === 'gen')
          ? source.arguments.at(-1)
          : undefined

      return (
        member !== undefined &&
        (constants.has(member) ||
          (program !== undefined && program.type !== 'SpreadElement' && isEmptyBody(program))) &&
        !reporting.test(context.sourceCode.getText(node))
      )
    }

    const reifies = (node: ESTree.Node) => {
      if (node.type !== 'CallExpression') {
        return false
      }

      const piped =
        node.callee.type === 'MemberExpression' &&
        node.callee.property.type === 'Identifier' &&
        node.callee.property.name === 'pipe'

      const last = piped ? node.arguments.at(-1) : node.callee

      const member =
        last === undefined || last.type === 'SpreadElement' ? undefined : effectMember(last)

      return member !== undefined && reifying.has(member)
    }

    const discards = (handler: ESTree.Node) => {
      const result = handled(handler)

      return result === undefined ? effectMember(handler) === 'succeed' : isConstantEffect(result)
    }

    const discardsInMatch = (handler: ESTree.Node) => {
      const result = handled(handler)

      return (
        discards(handler) ||
        (result !== undefined &&
          (handler.type === 'ArrowFunctionExpression' || handler.type === 'FunctionExpression') &&
          handler.params.length === 0 &&
          isEmptyValue(result))
      )
    }

    const onFailure = (options: ESTree.Node) =>
      options.type === 'ObjectExpression'
        ? options.properties.flatMap(property =>
            property.type === 'Property' &&
            property.key.type === 'Identifier' &&
            property.key.name === 'onFailure'
              ? [property.value]
              : [],
          )[0]
        : undefined

    return {
      ImportDeclaration(node) {
        for (const imported of effect.collect(node)) {
          if (discarding.has(imported.name)) {
            context.report({ node: imported.node, messageId: 'swallowed' })
          }
        }
      },
      ExpressionStatement({ expression }) {
        if (
          expression.type === 'YieldExpression' &&
          expression.argument !== null &&
          reifies(expression.argument)
        ) {
          context.report({ node: expression, messageId: 'swallowed' })
        }
      },
      MemberExpression(node) {
        const member = effectMember(node)

        if (member !== undefined && discarding.has(member)) {
          context.report({ node, messageId: 'swallowed' })
        }
      },
      CallExpression(node) {
        const member = effectMember(node.callee)
        const last = node.arguments.at(-1)

        if (member === undefined || last === undefined || last.type === 'SpreadElement') {
          return
        }

        const failure = matching.has(member) ? onFailure(last) : undefined

        if (
          (catchAll.has(member) && discards(last)) ||
          (failure !== undefined && discardsInMatch(failure))
        ) {
          context.report({ node, messageId: 'swallowed' })
        }
      },
    }
  },
})
