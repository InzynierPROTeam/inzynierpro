import { defineRule, type ESTree } from '@oxlint/plugins'

import { productionBackendSource } from '../../backend-source.ts'
import { effectBindings } from './effect-bindings.ts'

const discarding = new Set(['ignore', 'ignoreCause', 'orElseSucceed'])
const catchAll = new Set(['catch', 'catchCause', 'catchDefect', 'catchEager'])
const filtering = new Set(['catchCauseIf', 'catchIf'])
const matching = new Set(['match', 'matchEffect', 'matchCause', 'matchCauseEffect'])
const constants = new Set(['void', 'succeed', 'succeedNone', 'succeedSome'])
const reifying = new Set(['exit', 'option', 'result'])
const replacing = new Set(['as', 'asVoid'])

const handling = new Set([
  'catchCauseFilter',
  'catchCauseIf',
  'catchFilter',
  'catchIf',
  'catchReason',
  'catchReasons',
  'catchTag',
  'catchTags',
])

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

const isNothing = (node: ESTree.Node | undefined) =>
  node === undefined ||
  (node.type === 'Identifier' && node.name === 'undefined') ||
  (node.type === 'UnaryExpression' && node.operator === 'void')

const isLiteralTrue = (node: ESTree.Node | null | undefined) =>
  node?.type === 'Literal' && node.value === true

const isAlwaysTrue = (node: ESTree.Node | ESTree.SpreadElement) => {
  if (node.type === 'ArrowFunctionExpression' || node.type === 'FunctionExpression') {
    return node.body !== null && isLiteralTrue(returned(node.body))
  }

  const name = node.type === 'MemberExpression' ? node.property : node

  return name.type === 'Identifier' && name.name === 'constTrue'
}

const isFunction = (node: ESTree.Node): node is ESTree.ArrowFunctionExpression | ESTree.Function =>
  node.type === 'ArrowFunctionExpression' ||
  node.type === 'FunctionExpression' ||
  node.type === 'FunctionDeclaration'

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
        'This drops a failure. Handle the expected ones with Effect.catchTag or Effect.catchIf by recovering with a value or an action, or log the cause first.',
    },
  },
  create(context) {
    if (productionBackendSource(context.filename) === undefined) {
      return {}
    }

    const effect = effectBindings()
    const effectMember: EffectMember = effect.member
    const declared = new Map<string, ESTree.Node>()

    const resolved = (node: ESTree.Node) =>
      (node.type === 'Identifier' ? declared.get(node.name) : undefined) ?? node

    const handled = (handler: ESTree.Node) => {
      if (!isFunction(handler)) {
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
        (isNothingEffect(node) ||
          constants.has(member) ||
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

    const isNothingEffect = (node: ESTree.Node): boolean => {
      const source = unpiped(node)
      const call = source.type === 'CallExpression' ? source : undefined
      const member = effectMember(call?.callee ?? source)
      const [first] = call?.arguments ?? []
      const last = call?.arguments.at(-1)

      if (reporting.test(context.sourceCode.getText(node))) {
        return false
      }

      if (member === 'succeed') {
        return first === undefined || (first.type !== 'SpreadElement' && isNothing(first))
      }

      if (member === 'suspend' && last !== undefined && last.type !== 'SpreadElement') {
        const result = handled(last)

        return result !== undefined && isNothingEffect(result)
      }

      if (member === 'sync' || member === 'gen') {
        return last !== undefined && last.type !== 'SpreadElement' && isEmptyBody(last)
      }

      return member === 'void'
    }

    const drops = (handler: ESTree.Node) => {
      const result = handled(handler)

      return result !== undefined && isNothingEffect(result)
    }

    const replaces = (step: ESTree.Node | ESTree.SpreadElement) => {
      if (step.type === 'SpreadElement') {
        return false
      }

      const member = effectMember(step.type === 'CallExpression' ? step.callee : step)

      if (member !== undefined && replacing.has(member)) {
        return true
      }

      const next = step.type === 'CallExpression' ? step.arguments.at(-1) : undefined

      return (
        member === 'andThen' &&
        next !== undefined &&
        next.type !== 'SpreadElement' &&
        (isNothingEffect(next) || drops(next))
      )
    }

    const handlers = (node: ESTree.CallExpression) =>
      node.arguments.flatMap(argument => {
        if (argument.type === 'ObjectExpression') {
          return argument.properties.flatMap(property =>
            property.type === 'Property' ? [property.value] : [],
          )
        }

        const handler = argument.type === 'SpreadElement' ? undefined : resolved(argument)

        return handler !== undefined && isFunction(handler) ? [handler] : []
      })

    const discardsReified = (node: ESTree.CallExpression) => {
      const { callee } = node
      const member = effectMember(callee)

      if (member !== undefined && replacing.has(member)) {
        const [first] = node.arguments

        return first !== undefined && first.type !== 'SpreadElement' && reifies(first)
      }

      const method =
        callee.type === 'MemberExpression' &&
        callee.property.type === 'Identifier' &&
        callee.property.name === 'pipe'

      const piped = callee.type === 'Identifier' && callee.name === 'pipe'
      const plain = piped ? node.arguments : []
      const steps = method ? [callee.object, ...node.arguments] : plain

      const reified = steps.findIndex(step => {
        if (step.type === 'SpreadElement') {
          return false
        }

        const name = effectMember(step.type === 'CallExpression' ? step.callee : step)

        return name !== undefined && reifying.has(name)
      })

      return reified >= 0 && steps.slice(reified + 1).some(replaces)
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
      VariableDeclarator(node) {
        const { id, init } = node

        if (id.type !== 'Identifier' || init === null) {
          return
        }

        if (isFunction(init)) {
          declared.set(id.name, init)
        }

        const unread =
          init.type === 'YieldExpression' &&
          init.argument !== null &&
          reifies(init.argument) &&
          context.sourceCode
            .getDeclaredVariables(node)
            .every(variable => variable.references.every(reference => reference.init))

        if (unread) {
          context.report({ node: init, messageId: 'swallowed' })
        }
      },
      FunctionDeclaration(node) {
        if (node.id !== null) {
          declared.set(node.id.name, node)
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

        const everything =
          member !== undefined && filtering.has(member) && node.arguments.some(isAlwaysTrue)

        if (
          discardsReified(node) ||
          (everything && handlers(node).some(discards)) ||
          (member !== undefined && handling.has(member) && handlers(node).some(drops))
        ) {
          context.report({ node, messageId: 'swallowed' })

          return
        }

        if (member === undefined || last === undefined || last.type === 'SpreadElement') {
          return
        }

        const failure = matching.has(member) ? onFailure(last) : undefined

        if (
          (catchAll.has(member) && discards(resolved(last))) ||
          (failure !== undefined && discardsInMatch(failure))
        ) {
          context.report({ node, messageId: 'swallowed' })
        }
      },
    }
  },
})
