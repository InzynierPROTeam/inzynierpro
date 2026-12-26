import { defineRule } from '@oxlint/plugins'

import { productionBackendSource } from '../../backend-source.ts'
import { unitTraces } from './unit-traces.ts'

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
    const source = productionBackendSource(context.filename)

    return source === undefined ? {} : unitTraces(context, source)
  },
})
