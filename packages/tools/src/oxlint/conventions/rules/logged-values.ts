import { defineRule, type ESTree } from '@oxlint/plugins'

import { productionBackendSource } from '../../backend-source.ts'
import { memberPath } from './member-path.ts'

const logCalls = new Set([
  'Effect.annotateCurrentSpan',
  'Effect.annotateLogs',
  'Effect.log',
  'Effect.logDebug',
  'Effect.logError',
  'Effect.logFatal',
  'Effect.logInfo',
  'Effect.logTrace',
  'Effect.logWarning',
])

const privateNames = new Set(['body', 'email', 'payload', 'request'])

const loggedValues = (node: ESTree.Node): ReadonlyArray<ESTree.Node> => {
  if (node.type === 'ObjectExpression') {
    return node.properties.flatMap(property =>
      loggedValues(property.type === 'SpreadElement' ? property.argument : property.value),
    )
  }

  if (node.type === 'TemplateLiteral') {
    return node.expressions.flatMap(loggedValues)
  }

  return [node]
}

export const loggedValuesRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description: 'Log identifiers, not whole requests, payloads or e-mail addresses.',
    },
    schema: [],
    messages: {
      private:
        'Do not log `{{name}}`. Log the identifiers that locate the record; logs outlive the data.',
    },
  },
  create(context) {
    if (productionBackendSource(context.filename) === undefined) {
      return {}
    }

    return {
      CallExpression(node) {
        if (!logCalls.has(memberPath(node.callee) ?? '')) {
          return
        }

        for (const value of node.arguments.flatMap(loggedValues)) {
          const name = memberPath(value)?.split('.').at(-1)

          if (name !== undefined && privateNames.has(name)) {
            context.report({ node: value, messageId: 'private', data: { name } })
          }
        }
      },
    }
  },
})
