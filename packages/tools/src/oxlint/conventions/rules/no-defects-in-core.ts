import { defineRule, type ESTree } from '@oxlint/plugins'

import { backendUnitSource, type BackendLayer } from '../../backend-source.ts'

const defectFunctions = new Set(['die', 'dieMessage', 'orDie', 'orDieWith'])
const coreLayers: ReadonlyArray<BackendLayer> = ['domain', 'application', 'ports', 'http']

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

    if (source?.layer === undefined || source.test !== undefined) {
      return {}
    }

    if (!coreLayers.includes(source.layer)) {
      return {}
    }

    const report = (node: ESTree.Node) => context.report({ node, messageId: 'defect' })

    return {
      MemberExpression(node) {
        if (
          node.object.type === 'Identifier' &&
          node.object.name === 'Effect' &&
          node.property.type === 'Identifier' &&
          defectFunctions.has(node.property.name)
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
