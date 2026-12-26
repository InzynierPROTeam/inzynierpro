import { defineRule, type ESTree } from '@oxlint/plugins'

import { productionBackendSource, productionUnitSource } from '../../backend-source.ts'
import { memberPath } from './member-path.ts'

const logCalls = new Set([
  'Effect.annotateCurrentSpan',
  'Effect.annotateLogs',
  'Effect.annotateLogsScoped',
  'Effect.annotateSpans',
  'Effect.log',
  'Effect.logDebug',
  'Effect.logError',
  'Effect.logFatal',
  'Effect.logInfo',
  'Effect.logTrace',
  'Effect.logWarning',
])

const spanCalls = new Set([
  'Effect.fn',
  'Effect.makeSpan',
  'Effect.useSpan',
  'Effect.withSpan',
  'Effect.withSpanScoped',
])

const privateName =
  /^(?:authorization|body|cookie|otp|payload|request|user)$|(?:email|password|secret|token)$/i

const locator =
  /^(?:_tag|attempts?|cause|count|duration|error|kind|length|reason|service|size|status|total|type)$|(?:[a-z]Ids?|^ids?|Count|Kind|Status|Type|Ms|Seconds)$/

const wrappers = new Set(['JSON.stringify', 'String'])

const loggedValues = (node: ESTree.Node): ReadonlyArray<ESTree.Node> => {
  if (node.type === 'ObjectExpression') {
    return node.properties.flatMap(property =>
      loggedValues(property.type === 'SpreadElement' ? property.argument : property.value),
    )
  }

  if (node.type === 'TemplateLiteral') {
    return node.expressions.flatMap(loggedValues)
  }

  if (node.type === 'CallExpression' && wrappers.has(memberPath(node.callee) ?? '')) {
    return node.arguments.flatMap(loggedValues)
  }

  if (node.type === 'ArrayExpression') {
    return node.elements.flatMap(element => (element === null ? [] : loggedValues(element)))
  }

  if (
    node.type === 'LogicalExpression' ||
    (node.type === 'BinaryExpression' && node.operator === '+')
  ) {
    return [...loggedValues(node.left), ...loggedValues(node.right)]
  }

  if (node.type === 'ConditionalExpression') {
    return [...loggedValues(node.consequent), ...loggedValues(node.alternate)]
  }

  return [node]
}

const spanAttributes = (node: ESTree.Node): ReadonlyArray<ESTree.Node> =>
  node.type === 'ObjectExpression'
    ? node.properties.flatMap(property =>
        property.type === 'Property' &&
        property.key.type === 'Identifier' &&
        property.key.name === 'attributes'
          ? [property.value]
          : [],
      )
    : []

export const loggedValuesRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description: 'Log identifiers, not whole requests, users, e-mail addresses or secrets.',
    },
    schema: [],
    messages: {
      data: 'Log identifiers, counts and kinds in a module or workflow, not `{{name}}`.',
      private:
        'Do not log `{{name}}`. Log the identifiers that locate the record; logs outlive the data.',
    },
  },
  create(context) {
    if (productionBackendSource(context.filename) === undefined) {
      return {}
    }

    const inUnit = productionUnitSource(context.filename) !== undefined

    return {
      CallExpression(node) {
        const call = memberPath(node.callee) ?? ''
        const logged = logCalls.has(call) ? node.arguments : []
        const attributes = spanCalls.has(call) ? node.arguments.flatMap(spanAttributes) : []

        for (const value of [...logged, ...attributes].flatMap(loggedValues)) {
          const name = memberPath(value)?.split('.').at(-1)

          if (name !== undefined && privateName.test(name)) {
            context.report({ node: value, messageId: 'private', data: { name } })
          } else if (inUnit && name !== undefined && !locator.test(name)) {
            context.report({ node: value, messageId: 'data', data: { name } })
          }
        }
      },
    }
  },
})
