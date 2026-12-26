import { defineRule, type ESTree } from '@oxlint/plugins'
import { Predicate } from 'effect'

import { productionBackendSource } from '../../backend-source.ts'

const contextModule = 'effect/Context'
const factories = new Set(['Reference', 'Service'])

const isLiteralKey = (node: ESTree.Node | undefined) =>
  node?.type === 'Literal' && Predicate.isString(node.value)

const isClassTag = (factory: ESTree.MemberExpression) => {
  const applied = factory.parent
  const keyed = applied?.parent
  const declared = keyed?.parent

  return (
    factory.object.type === 'Identifier' &&
    factory.object.name === 'Context' &&
    applied?.type === 'CallExpression' &&
    applied.callee === factory &&
    applied.arguments.length === 0 &&
    keyed?.type === 'CallExpression' &&
    keyed.callee === applied &&
    isLiteralKey(keyed.arguments[0]) &&
    declared?.type === 'ClassDeclaration' &&
    declared.superClass === keyed
  )
}

const isLiteralReference = (factory: ESTree.Node) =>
  factory.parent?.type === 'CallExpression' &&
  factory.parent.callee === factory &&
  isLiteralKey(factory.parent.arguments[0])

export const contextKeysRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description:
        'Declare every context key where the layer rules can see it, so that no file reaches a service by writing its key again.',
    },
    schema: [],
    messages: {
      service:
        'Declare a service tag as `class Name extends Context.Service<Name, Shape>()(key)` with a literal key. Any other form takes a service by its key without importing it.',
      reference:
        'Call Context.Reference with a literal key, so that a key taken from a service is found.',
      alias:
        'Use Context as `Context.member`. Renaming or destructuring it hides which keys it makes.',
    },
  },
  create(context) {
    if (productionBackendSource(context.filename) === undefined) {
      return {}
    }

    const contexts = new Set(['Context'])
    const roots = new Set<string>()

    const isContext = (node: ESTree.Node) =>
      node.type === 'Identifier'
        ? contexts.has(node.name)
        : node.type === 'MemberExpression' &&
          node.object.type === 'Identifier' &&
          roots.has(node.object.name) &&
          node.property.type === 'Identifier' &&
          node.property.name === 'Context'

    const checkAlias = (node: ESTree.Node) => {
      const { parent } = node

      if (
        (parent?.type === 'VariableDeclarator' && parent.init === node) ||
        (parent?.type === 'MemberExpression' && parent.object === node && parent.computed)
      ) {
        context.report({ node, messageId: 'alias' })
      }
    }

    return {
      ImportDeclaration(node) {
        const source = node.source.value

        if (node.importKind === 'type' || (source !== 'effect' && source !== contextModule)) {
          return
        }

        for (const specifier of node.specifiers) {
          if (specifier.type === 'ImportNamespaceSpecifier') {
            const bound = source === contextModule ? contexts : roots

            bound.add(specifier.local.name)
          } else if (
            specifier.type === 'ImportSpecifier' &&
            specifier.importKind !== 'type' &&
            specifier.imported.type === 'Identifier'
          ) {
            if (source === 'effect' && specifier.imported.name === 'Context') {
              contexts.add(specifier.local.name)
            } else if (source === contextModule && factories.has(specifier.imported.name)) {
              const messageId = specifier.imported.name === 'Service' ? 'service' : 'reference'

              context.report({ node: specifier, messageId })
            }
          }
        }
      },
      Identifier(node) {
        if (contexts.has(node.name)) {
          checkAlias(node)
        }
      },
      MemberExpression(node) {
        if (isContext(node)) {
          checkAlias(node)
        }

        if (node.computed || node.property.type !== 'Identifier' || !isContext(node.object)) {
          return
        }

        if (node.property.name === 'Service' && !isClassTag(node)) {
          context.report({ node, messageId: 'service' })
        } else if (node.property.name === 'Reference' && !isLiteralReference(node)) {
          context.report({ node, messageId: 'reference' })
        }
      },
    }
  },
})
