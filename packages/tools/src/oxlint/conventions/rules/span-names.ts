import { defineRule, type ESTree } from '@oxlint/plugins'

import { backendSource, spanModule, staticSpecifier } from '../../backend-source.ts'
import { memberPath } from './member-path.ts'

const effectFn = 'Effect.fn'

const spanCalls = new Set([
  effectFn,
  'Effect.makeSpan',
  'Effect.makeSpanScoped',
  'Effect.useSpan',
  'Effect.withSpan',
  'Effect.withSpanScoped',
  'Layer.span',
  'Layer.withSpan',
  'Stream.withSpan',
])

const unnamedFn = new Set(['ArrowFunctionExpression', 'FunctionExpression', 'ObjectExpression'])
const functionName = /^[a-z][A-Za-z0-9]*$/

export const spanNamesRule = defineRule({
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Name every span `<Module>.<File>.<function>`, so a trace tells which module ran.',
    },
    schema: [],
    messages: {
      misnamed:
        'Name this span `{{owner}}.<function>`, written out as text: module or folder, file, function.',
      repeated: 'This file already has a span named `{{name}}`. Name each operation on its own.',
    },
  },
  create(context) {
    const source = backendSource(context.filename)

    if (source === undefined || source.test !== undefined) {
      return {}
    }

    const owner = `${spanModule(source)}.${source.name}`
    const used = new Set<string>()

    const nameOf = (called: string, args: ReadonlyArray<ESTree.Argument>) => {
      if (called === effectFn) {
        const [first] = args

        return first === undefined ? undefined : staticSpecifier(first)
      }

      return args.map(staticSpecifier).find(name => name !== undefined)
    }

    return {
      CallExpression(node) {
        const called = memberPath(node.callee)

        if (called === undefined || !spanCalls.has(called)) {
          return
        }

        if (called === effectFn && unnamedFn.has(node.arguments[0]?.type ?? '')) {
          return
        }

        const name = nameOf(called, node.arguments)

        if (
          name === undefined ||
          !name.startsWith(`${owner}.`) ||
          !functionName.test(name.slice(owner.length + 1))
        ) {
          context.report({ node, messageId: 'misnamed', data: { owner } })

          return
        }

        if (used.has(name)) {
          context.report({ node, messageId: 'repeated', data: { name } })
        }

        used.add(name)
      },
    }
  },
})
