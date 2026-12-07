import { defineRule, type ESTree } from '@oxlint/plugins'

import { normalizedPath } from './path.ts'

const wrappers = new Set(['ItemGroup'])
const boundaries = new Set(['SuspenseQuery', 'SuspenseInfiniteQuery', 'SuspenseQueryWrapper'])
const stateFallbacks = new Set(['fallback', 'noDataFallback', 'errorFallback'])
const stateComponent = /(?:Skeleton|Error|Empty)$/

const elementName = (node: ESTree.JSXOpeningElement) =>
  node.name.type === 'JSXIdentifier' ? node.name.name : undefined

const isBoundaryElement = (node: ESTree.Node | null) =>
  node?.type === 'JSXElement' && boundaries.has(elementName(node.openingElement) ?? '')

const isComponentElement = (node: ESTree.Node) =>
  node.type === 'JSXElement' && /^[A-Z]/.test(elementName(node.openingElement) ?? '')

function isRenderedByBoundary(node: ESTree.Node): boolean {
  let parent = node.parent

  while (parent !== null && parent.type !== 'Program') {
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
      return true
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

export const listWrapperAboveSuspenseRule = defineRule({
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Render a list wrapper once above the Suspense boundary instead of in each state.',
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

        if (name === undefined || !wrappers.has(name)) {
          return
        }

        if (isRenderedByBoundary(node) || isStateComponentRoot(node)) {
          context.report({ node, messageId: 'wrapper', data: { name } })
        }
      },
    }
  },
})
