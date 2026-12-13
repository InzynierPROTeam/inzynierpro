import { defineRule, type ESTree } from '@oxlint/plugins'
import { Predicate } from 'effect'

import { normalizedPath } from './path.ts'

const sectionClass = /(?:^|\s)(?:app-)?layout-section(?:\s|$)/
const heading = /^(?:h[1-6]|SectionHeaderTitle)$/

const boundaries = new Set(['SuspenseQuery', 'SuspenseInfiniteQuery', 'SuspenseQueryWrapper'])
const stateFallbacks = new Set(['fallback', 'noDataFallback', 'errorFallback'])
const stateComponent = /(?:Skeleton|Error|Empty)$/

const elementName = (node: ESTree.JSXOpeningElement) =>
  node.name.type === 'JSXIdentifier' ? node.name.name : undefined

const isBoundaryElement = (node: ESTree.Node | null): node is ESTree.JSXElement =>
  node?.type === 'JSXElement' && boundaries.has(elementName(node.openingElement) ?? '')

const isComponentElement = (node: ESTree.Node) =>
  node.type === 'JSXElement' && /^[A-Z]/.test(elementName(node.openingElement) ?? '')

function isLayoutSection(node: ESTree.JSXOpeningElement) {
  return node.attributes.some(
    attr =>
      attr.type === 'JSXAttribute' &&
      attr.name.type === 'JSXIdentifier' &&
      attr.name.name === 'className' &&
      attr.value?.type === 'Literal' &&
      Predicate.isString(attr.value.value) &&
      sectionClass.test(attr.value.value),
  )
}

function isStaticHeading(node: ESTree.JSXElement, name: string) {
  if (!heading.test(name) || node.children.length === 0) {
    return false
  }

  return node.children.every(child => {
    if (child.type === 'JSXText') {
      return true
    }

    if (child.type !== 'JSXExpressionContainer') {
      return false
    }

    const value = child.expression

    if (value.type === 'Literal') {
      return true
    }

    return (
      value.type === 'CallExpression' &&
      value.arguments.length === 0 &&
      value.callee.type === 'MemberExpression' &&
      value.callee.object.type === 'Identifier' &&
      value.callee.object.name === 'm' &&
      (value.callee.property.type === 'Literal' || !value.callee.computed)
    )
  })
}

function hidesEmptyResults(node: ESTree.JSXElement) {
  return node.openingElement.attributes.some(
    attr =>
      attr.type === 'JSXAttribute' &&
      attr.name.type === 'JSXIdentifier' &&
      attr.name.name === 'noDataFallback' &&
      attr.value?.type === 'JSXExpressionContainer' &&
      attr.value.expression.type === 'Literal' &&
      attr.value.expression.value === null,
  )
}

const headers = new Set(['SectionHeader', 'SectionHeaderContent'])

function isRenderedByBoundary(node: ESTree.Node, title = false): boolean {
  let parent = node.parent

  while (parent !== null && parent.type !== 'Program') {
    if (
      title &&
      (parent.type === 'ConditionalExpression' ||
        parent.type === 'LogicalExpression' ||
        parent.type === 'CallExpression')
    ) {
      return false
    }

    if (
      parent.type === 'JSXElement' &&
      title &&
      headers.has(elementName(parent.openingElement) ?? '')
    ) {
      parent = parent.parent
      continue
    }

    if (isComponentElement(parent) && !isBoundaryElement(parent)) {
      return false
    }

    if (
      parent.type === 'JSXAttribute' &&
      parent.name.type === 'JSXIdentifier' &&
      stateFallbacks.has(parent.name.name) &&
      parent.parent.type === 'JSXOpeningElement' &&
      boundaries.has(elementName(parent.parent) ?? '')
    ) {
      return true
    }

    if (
      (parent.type === 'ArrowFunctionExpression' || parent.type === 'FunctionExpression') &&
      parent.parent?.type === 'JSXExpressionContainer' &&
      isBoundaryElement(parent.parent.parent)
    ) {
      return !title || !hidesEmptyResults(parent.parent.parent)
    }

    parent = parent.parent
  }

  return false
}

function owningFunction(node: ESTree.Node): ESTree.Node | null {
  const parent = node.parent

  if (parent?.type === 'ArrowFunctionExpression') {
    return parent
  }

  if (parent?.type === 'ReturnStatement') {
    const body = parent.parent

    return body?.type === 'BlockStatement' ? body.parent : null
  }

  return null
}

function isStateComponentRoot(node: ESTree.Node): boolean {
  const component = owningFunction(node)

  if (component?.type === 'FunctionDeclaration') {
    return component.id !== null && stateComponent.test(component.id.name)
  }

  const declarator = component?.parent

  return (
    declarator?.type === 'VariableDeclarator' &&
    declarator.id.type === 'Identifier' &&
    stateComponent.test(declarator.id.name)
  )
}

function matchingFallback(node: ESTree.JSXElement) {
  const render = owningFunction(node)

  if (render?.parent?.type !== 'JSXExpressionContainer') {
    return
  }

  const query = render.parent.parent

  if (query?.type !== 'JSXElement' || !isBoundaryElement(query)) {
    return
  }

  const wrapper = query.parent

  if (
    wrapper?.type !== 'JSXElement' ||
    elementName(wrapper.openingElement) !== 'SuspenseQueryWrapper'
  ) {
    return
  }

  for (const attr of wrapper.openingElement.attributes) {
    if (
      attr.type === 'JSXAttribute' &&
      attr.name.type === 'JSXIdentifier' &&
      attr.name.name === 'fallback' &&
      attr.value?.type === 'JSXExpressionContainer' &&
      attr.value.expression.type === 'JSXElement'
    ) {
      return attr.value.expression.openingElement
    }
  }
}

export const listWrapperAboveSuspenseRule = defineRule({
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Keep shared layout, static headings and list wrappers above query boundaries.',
    },
    schema: [],
    messages: {
      wrapper:
        'Render {{name}} once above SuspenseQueryWrapper and let each state (loaded, skeleton, empty, error) render only its children.',
    },
  },
  create(context) {
    const filename = normalizedPath(context.filename)

    if (!/\/apps\/[^/]+\/src\/.*\.tsx$/.test(filename) || /\.(test|spec)\.tsx$/.test(filename)) {
      return {}
    }

    return {
      JSXElement(node) {
        const name = elementName(node.openingElement)

        if (!name) {
          return
        }

        const layout = isLayoutSection(node.openingElement)
        const title = isStaticHeading(node, name)

        if (name === 'ItemGroup' || layout || title) {
          if (isRenderedByBoundary(node, title) || isStateComponentRoot(node)) {
            context.report({ node, messageId: 'wrapper', data: { name } })
          }

          return
        }

        if (!['div', 'ul', 'ol', 'section'].includes(name)) {
          return
        }

        const fallback = matchingFallback(node)

        if (
          fallback &&
          context.sourceCode.getText(fallback) === context.sourceCode.getText(node.openingElement)
        ) {
          context.report({ node, messageId: 'wrapper', data: { name } })
        }
      },
    }
  },
})
