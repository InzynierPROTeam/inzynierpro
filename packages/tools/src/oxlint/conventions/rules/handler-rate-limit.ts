import { defineRule } from '@oxlint/plugins'

import { normalizedPath } from './path.ts'

export const unlimitedEndpoints = [
  {
    endpoint: 'CheckHealth',
    reason:
      'Container and load balancer probes poll the health check; a limit would mark the API unhealthy.',
  },
] as const satisfies ReadonlyArray<{ readonly endpoint: string; readonly reason: string }>

const handlersFile =
  /\/packages\/backend\/src\/(?:modules|workflows)\/[^/]+\/http\/(?:[^/]+\/)*[A-Za-z0-9]*Handlers\.ts$/

const limitCall = /\blimitBy(?:User|Client)\(/

const unlimited = new Set<string>(unlimitedEndpoints.map(({ endpoint }) => endpoint))

export const handlerRateLimitRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description: 'Start every API endpoint handler with its rate limit (ADR-0026).',
    },
    schema: [],
    messages: {
      missing:
        'Start the `{{endpoint}}` handler with `limitByClient(publicReadLimit)` for anonymous endpoints or `limitByUser(accountReadLimit | accountWriteLimit)` for signed-in ones, and declare `RateLimitExceeded` in its contract. A new tier needs a reason in ADR-0026; an endpoint without a limit needs an entry with its reason in `unlimitedEndpoints`.',
    },
  },
  create(context) {
    if (!handlersFile.test(normalizedPath(context.filename))) {
      return {}
    }

    return {
      CallExpression(node) {
        const { callee } = node
        const [name, handler] = node.arguments

        if (
          callee.type !== 'MemberExpression' ||
          callee.property.type !== 'Identifier' ||
          !['handle', 'handleRaw'].includes(callee.property.name) ||
          name?.type !== 'Literal' ||
          handler === undefined ||
          unlimited.has(String(name.value))
        ) {
          return
        }

        if (!limitCall.test(context.sourceCode.getText(handler))) {
          context.report({
            node: name,
            messageId: 'missing',
            data: { endpoint: String(name.value) },
          })
        }
      },
    }
  },
})
