import { defineRule, type ESTree } from '@oxlint/plugins'

import { normalizedPath } from './path.ts'

const productSource = /\/(?:apps|packages)\/(?!(?:e2e|tools|utils)\/)[^/]+\/src\//
const testFile = /\.(?:test|spec)\.[cm]?[jt]sx?$/
const dot = /[·•◦]/
const dashBetweenValues = /^ [-–—] $/
const joinSeparator = /[·•◦–—]|^ - $/

type Side = 'element' | 'none' | 'text' | 'value'

const isBlank = (child: ESTree.JSXChild) =>
  (child.type === 'JSXText' && child.value.trim() === '') ||
  (child.type === 'JSXExpressionContainer' &&
    (child.expression.type === 'JSXEmptyExpression' ||
      (child.expression.type === 'Literal' && String(child.expression.value).trim() === '')))

const sideOf = (text: string, siblings: ReadonlyArray<ESTree.JSXChild>): Side => {
  if (text.trim() !== '') {
    return 'text'
  }

  const neighbour = siblings.find(child => !isBlank(child))

  if (neighbour === undefined) {
    return 'none'
  }

  if (neighbour.type === 'JSXExpressionContainer') {
    return 'value'
  }

  return neighbour.type === 'JSXText' ? 'text' : 'element'
}

const separatesValues = (children: ReadonlyArray<ESTree.JSXChild>, index: number) => {
  const child = children[index]

  if (child?.type !== 'JSXText') {
    return false
  }

  const parts = child.value.split(dot)

  if (parts.length === 1) {
    return false
  }

  const before = sideOf(parts[0] ?? '', children.slice(0, index).toReversed())
  const after = sideOf(parts.at(-1) ?? '', children.slice(index + 1))
  const sides = [before, after]

  return sides.includes('value') && sides.every(side => side === 'text' || side === 'value')
}

export const joinedLabelsRule = defineRule({
  meta: {
    type: 'problem',
    docs: { description: 'Join label parts with joinWithDivider.' },
    schema: [],
    messages: {
      join: 'Join these parts with joinWithDivider from @inzpro/utils/string.',
    },
  },
  create(context) {
    const path = normalizedPath(context.filename)

    if (testFile.test(path) || !productSource.test(path)) {
      return {}
    }

    const checkChildren = (node: ESTree.JSXElement | ESTree.JSXFragment) => {
      for (const [index, child] of node.children.entries()) {
        if (separatesValues(node.children, index)) {
          context.report({ node: child, messageId: 'join' })
        }
      }
    }

    return {
      TemplateLiteral(node) {
        if (node.parent.type === 'TaggedTemplateExpression') {
          return
        }

        const joined = node.quasis.some((quasi, index) => {
          const text = quasi.value.cooked ?? quasi.value.raw
          const isBetweenValues = index > 0 && index < node.quasis.length - 1

          return dot.test(text) || (isBetweenValues && dashBetweenValues.test(text))
        })

        if (joined) {
          context.report({ node, messageId: 'join' })
        }
      },
      CallExpression(node) {
        const [separator] = node.arguments

        if (
          node.callee.type === 'MemberExpression' &&
          node.callee.property.type === 'Identifier' &&
          node.callee.property.name === 'join' &&
          separator?.type === 'Literal' &&
          joinSeparator.test(String(separator.value))
        ) {
          context.report({ node, messageId: 'join' })
        }
      },
      JSXElement: checkChildren,
      JSXFragment: checkChildren,
    }
  },
})
