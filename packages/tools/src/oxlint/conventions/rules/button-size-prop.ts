import { defineRule, type ESTree } from '@oxlint/plugins'

import { isFrontendSource, normalizedPath } from './path.ts'

const uiSource = '/packages/ui/src/'
const testFile = /\.(?:test|spec)\.[cm]?[jt]sx?$/
const tokenBoundary = /[\s'"`{}(),]+/
const ownSizeClass = /^(?:[^:[\]]+:)*!?size-(?:\d|\[)/

const hasEmptySize = (element: ESTree.JSXOpeningElement) =>
  element.attributes.some(
    attribute =>
      attribute.type === 'JSXAttribute' &&
      attribute.name.type === 'JSXIdentifier' &&
      attribute.name.name === 'size' &&
      attribute.value?.type === 'Literal' &&
      attribute.value.value === 'empty',
  )

export const buttonSizePropRule = defineRule({
  meta: {
    type: 'problem',
    docs: { description: 'Size a Button with its size prop.' },
    schema: [],
    messages: {
      sizeClass:
        'Give an icon Button an `icon-*` size instead of `empty` with its own size classes. Add a variant to @inzpro/ui when none fits.',
    },
  },
  create(context) {
    const path = normalizedPath(context.filename)

    if (testFile.test(path) || !(isFrontendSource(path) || path.includes(uiSource))) {
      return {}
    }

    return {
      JSXAttribute(node) {
        const element = node.parent

        if (
          node.name.type !== 'JSXIdentifier' ||
          node.name.name !== 'className' ||
          node.value === null ||
          element.type !== 'JSXOpeningElement' ||
          element.name.type !== 'JSXIdentifier' ||
          element.name.name !== 'Button' ||
          !hasEmptySize(element)
        ) {
          return
        }

        const tokens = context.sourceCode.getText(node.value).split(tokenBoundary)

        if (tokens.some(token => ownSizeClass.test(token))) {
          context.report({ node, messageId: 'sizeClass' })
        }
      },
    }
  },
})
