import { defineRule } from '@oxlint/plugins'

import { legacyModuleSource, productionBackendSource } from '../../backend-source.ts'
import { apiFileRole } from '../../source-role-policy.ts'
import { normalizedPath } from './path.ts'
import { serviceTraces } from './service-traces.ts'
import { traceCheck } from './trace-check.ts'
import { unitTraces } from './unit-traces.ts'

const pascalCase = (kebab: string) =>
  kebab
    .split('-')
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join('')

export const tracedBackendOperationsRule = defineRule({
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Build commands, queries, service methods and adapter methods with Effect.fn so each call gets a span.',
    },
    schema: [],
    messages: {
      untraced: "Build `{{name}}` with `Effect.fn('{{span}}')` so the operation gets a span.",
      misnamed: 'Name the span of `{{name}}` after its owner, for example `{{span}}`.',
      construction:
        'Construct {{tag}} with `{{tag}}.of(...)`, so its methods are traced and checked.',
      literal:
        'Write the methods out in the object literal given to `.of`, so the span of each is checked.',
    },
  },
  create(context) {
    const filename = normalizedPath(context.filename)

    const module = legacyModuleSource(filename)?.unit.name

    if (!module) {
      const source = productionBackendSource(filename)

      return source === undefined ? {} : unitTraces(context, source)
    }

    const { role, adapter } = apiFileRole(filename)
    const service = !adapter && role === 'service'
    const operation = role === 'command' || role === 'query'

    const check = traceCheck(context, operation || service, service)

    if (operation || role === 'job' || role === 'event-handler') {
      const prefix = pascalCase(module)

      return {
        ExportNamedDeclaration(node) {
          if (operation && node.declaration?.type === 'FunctionDeclaration') {
            const name = node.declaration.id?.name ?? ''

            context.report({
              node,
              messageId: 'untraced',
              data: { name, span: prefix + '.' + name },
            })
          }

          if (node.declaration?.type !== 'VariableDeclaration') {
            return
          }

          for (const declarator of node.declaration.declarations) {
            if (declarator.id.type === 'Identifier') {
              const { name } = declarator.id

              check(declarator, name, declarator.init, `${prefix}.${name}`)
            }
          }
        },
      }
    }

    if (!adapter && !service) {
      return {}
    }

    return serviceTraces(context, service)
  },
})
