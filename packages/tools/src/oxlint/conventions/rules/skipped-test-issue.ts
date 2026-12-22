import { defineRule, type ESTree } from '@oxlint/plugins'
import { Predicate } from 'effect'

import { rewrittenBackendSource } from '../../backend-source.ts'
import { completeTestCall, enabledOptions } from '../../test-calls.ts'

const skipping = ['skip', 'todo', 'skipIf', 'runIf']
const issueReference = /#\d+/

const titleOf = (argument: ESTree.Argument | undefined) => {
  if (argument?.type === 'Literal' && Predicate.isString(argument.value)) {
    return argument.value
  }

  if (argument?.type === 'TemplateLiteral') {
    return argument.quasis.map(quasi => quasi.value.raw).join(' ')
  }

  return ''
}

export const skippedTestIssueRule = defineRule({
  meta: {
    type: 'problem',
    docs: { description: 'Skip a backend test only with the issue that brings it back.' },
    schema: [],
    messages: {
      issue: 'Name the issue in the title of a skipped test, as in `saves a draft (#123)`.',
    },
  },
  create(context) {
    if (rewrittenBackendSource(context.filename)?.test === undefined) {
      return {}
    }

    return {
      CallExpression(node) {
        const call = completeTestCall(node)

        if (
          call !== undefined &&
          [...call.members, ...enabledOptions(node)].some(name => skipping.includes(name)) &&
          !issueReference.test(titleOf(node.arguments[0]))
        ) {
          context.report({ node, messageId: 'issue' })
        }
      },
    }
  },
})
