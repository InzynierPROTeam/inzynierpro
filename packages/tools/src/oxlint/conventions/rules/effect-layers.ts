import { defineRule } from '@oxlint/plugins'

import { backendSource, productionUnitSource } from '../../backend-source.ts'
import { effectUnitLayers } from './effect-unit-layers.ts'
import { normalizedPath } from './path.ts'

export const effectLayersRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description: 'Keep services, ports, adapters and composition in their owning files.',
    },
    schema: [],
    messages: {
      live: 'Use layer for the implementation and a namespace import at the composition root.',
      service: 'Export one Context.Service with static readonly layer in its own file.',
      identifier: 'Use {{expected}} as the Context.Service identifier.',
      contract:
        'Capture dependencies in the layer. Public methods must not require other services.',
      adapter:
        'Export the adapter as layer. Keep its application contract free of adapter details.',
      composition:
        'Register owned layers in layers.ts and wire dependencies in the composition root.',
      placement:
        'Keep service tags in application services, ports, readers, repositories or queue files. Keep queue construction in a queue file.',
      port: 'A port only declares a contract. Implement it in an adapter in infrastructure/.',
      declaration: 'Declare a Layer in an adapter, a service, handlers or layers.ts.',
    },
  },
  create(context) {
    const path = normalizedPath(context.filename)
    const unitSource = productionUnitSource(path)

    if (unitSource !== undefined) {
      return effectUnitLayers(context, unitSource)
    }

    const source = backendSource(path)

    const shared =
      source !== undefined && source.unit.kind !== 'module' && source.unit.kind !== 'workflow'

    if (!shared || /\.(test|spec)\.ts$/.test(path)) {
      return {}
    }

    return {
      VariableDeclarator(node) {
        if (node.id.type === 'Identifier' && /^[A-Z]\w*Live$/.test(node.id.name)) {
          context.report({ node, messageId: 'live' })
        }
      },
    }
  },
})
