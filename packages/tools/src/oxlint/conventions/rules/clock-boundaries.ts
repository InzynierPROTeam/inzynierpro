import { defineRule, type ESTree } from '@oxlint/plugins'

import { productionBackendSource, type BackendSource } from '../../backend-source.ts'
import { memberPath } from './member-path.ts'

const reads =
  /^(?:DateTime\.(?:now|nowAsDate|nowInCurrentZone|nowUnsafe)|Effect\.clockWith|Clock\.[a-z]\w*)$/

const clockModule = /^effect\/Clock$/

const receivesTime = (source: BackendSource) =>
  source.layer === 'ports' ||
  source.layer === 'http' ||
  source.layer === 'responses' ||
  (source.layer === 'infrastructure' && source.path.includes('/infrastructure/persistence/'))

export const clockBoundariesRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description:
        'Commands and queries read the clock; persistence and transport receive the time.',
    },
    schema: [],
    messages: {
      clock: 'Take the time as an argument from the command or query that read it.',
    },
  },
  create(context) {
    const source = productionBackendSource(context.filename)

    if (source === undefined || !receivesTime(source)) {
      return {}
    }

    const report = (node: ESTree.Node) => context.report({ node, messageId: 'clock' })

    return {
      MemberExpression(node) {
        if (reads.test(memberPath(node) ?? '')) {
          report(node)
        }
      },
      ImportDeclaration(node) {
        if (node.importKind !== 'type' && clockModule.test(node.source.value)) {
          report(node)
        }
      },
    }
  },
})
