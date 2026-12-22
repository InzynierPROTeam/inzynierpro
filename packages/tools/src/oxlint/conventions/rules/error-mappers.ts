import { defineRule, type ESTree } from '@oxlint/plugins'

import { legacyModuleSource } from '../../backend-source.ts'
import { memberPath } from './member-path.ts'
import { normalizedPath } from './path.ts'

const adapterFile = /\/packages\/backend\/src\/modules\/[^/]+\/infrastructure\/(?!.*\.test\.ts$)/

const wrapsCauseOnly = (node: ESTree.Node | undefined) =>
  node?.type === 'ArrowFunctionExpression' &&
  node.body.type === 'NewExpression' &&
  node.body.arguments[0]?.type === 'ObjectExpression' &&
  node.body.arguments[0].properties.every(
    property =>
      property.type === 'Property' &&
      property.key.type === 'Identifier' &&
      property.key.name === 'cause',
  )

export const errorMappersRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description:
        'Declare each infrastructure error mapper once, with wrapCause, beside its error class.',
    },
    schema: [],
    messages: {
      declare:
        'Use the to<ErrorName> mapper from application/errors.ts, declared there with wrapCause.',
    },
  },
  create(context) {
    if (
      legacyModuleSource(context.filename) === undefined ||
      !adapterFile.test(normalizedPath(context.filename))
    ) {
      return {}
    }

    return {
      CallExpression(node) {
        const [mapper] = node.arguments

        if (
          memberPath(node.callee) === 'Effect.mapError' &&
          mapper?.type !== 'SpreadElement' &&
          wrapsCauseOnly(mapper)
        ) {
          context.report({ node, messageId: 'declare' })
        }
      },
    }
  },
})
