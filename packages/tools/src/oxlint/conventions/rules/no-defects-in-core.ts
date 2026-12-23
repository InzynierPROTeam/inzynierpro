import { defineRule, type ESTree } from '@oxlint/plugins'

import { backendUnitSource, type BackendLayer } from '../../backend-source.ts'
import { effectBindings } from './effect-bindings.ts'
import { memberPath } from './member-path.ts'

const defectFunctions = new Set(['die', 'dieMessage', 'orDie', 'orDieWith'])

const legacyLayers: ReadonlyArray<BackendLayer> = [
  'domain',
  'application',
  'ports',
  'http',
  'shared-mapper',
]

export const noDefectsInCoreRule = defineRule({
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Report expected module failures, such as missing data, as typed errors instead of defects.',
    },
    schema: [],
    messages: {
      defect:
        "Fail with a typed error from the module's domain/*Errors.ts and map it in http/*Errors.ts; a missing row is an expected outcome, not a defect.",
    },
  },
  create(context) {
    const source = backendUnitSource(context.filename)

    if (source?.layer === undefined || source.test !== undefined || source.testing) {
      return {}
    }

    if (source.legacy && !legacyLayers.includes(source.layer)) {
      return {}
    }

    const report = (node: ESTree.Node) => context.report({ node, messageId: 'defect' })
    const effect = effectBindings()

    return {
      ImportDeclaration(node) {
        if (node.source.value === 'effect/Layer') {
          for (const specifier of node.specifiers) {
            if (
              specifier.type === 'ImportSpecifier' &&
              specifier.imported.type === 'Identifier' &&
              specifier.imported.name === 'orDie'
            ) {
              report(specifier)
            }
          }
        }

        for (const imported of effect.collect(node)) {
          if (defectFunctions.has(imported.name)) {
            report(imported.node)
          }
        }
      },
      MemberExpression(node) {
        const member = effect.member(node)

        if (
          memberPath(node) === 'Layer.orDie' ||
          (member !== undefined && defectFunctions.has(member))
        ) {
          report(node)
        }
      },
      ThrowStatement(node) {
        if (!source.legacy) {
          report(node)
        }
      },
    }
  },
})
