import type { Context, ESTree } from '@oxlint/plugins'

import { memberPath } from './member-path.ts'

export const effectFnSpanName = (node: ESTree.Node | null | undefined) => {
  if (node?.type !== 'CallExpression' || node.callee.type !== 'CallExpression') {
    return undefined
  }

  const { callee, arguments: args } = node.callee

  if (memberPath(callee) !== 'Effect.fn') {
    return undefined
  }

  const [name] = args

  return name?.type === 'Literal' ? String(name.value) : ''
}

export const traceCheck =
  (context: Context, required: boolean, exact: boolean) =>
  (node: ESTree.Node, name: string, value: ESTree.Node | null | undefined, span: string) => {
    const actual = effectFnSpanName(value)

    if (
      (actual === undefined && required) ||
      value?.type === 'ArrowFunctionExpression' ||
      value?.type === 'FunctionExpression'
    ) {
      context.report({ node, messageId: 'untraced', data: { name, span } })

      return
    }

    if (actual !== undefined && (exact ? actual !== span : !actual.endsWith(`.${name}`))) {
      context.report({ node, messageId: 'misnamed', data: { name, span } })
    }
  }
