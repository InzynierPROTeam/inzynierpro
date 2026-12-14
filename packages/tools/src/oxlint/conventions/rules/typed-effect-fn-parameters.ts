import { defineRule, type ESTree } from '@oxlint/plugins'

import { memberPath } from './member-path.ts'

const functionBuilders = new Set(['Effect.fn', 'Effect.fnUntraced'])

const isFunctionBuilder = (callee: ESTree.Node) => {
  const builder = callee.type === 'CallExpression' ? callee.callee : callee
  const path = memberPath(builder)

  return path !== undefined && functionBuilders.has(path)
}

const isAnnotated = (parameter: ESTree.ParamPattern): boolean => {
  if (parameter.type === 'TSParameterProperty') {
    return true
  }

  if (parameter.type === 'AssignmentPattern') {
    return true
  }

  return Boolean(parameter.typeAnnotation)
}

const receivesContextualType = (node: ESTree.Node) => {
  let value = node

  while (value.parent?.type === 'Property' || value.parent?.type === 'ObjectExpression') {
    value = value.parent
  }

  const { parent } = value

  if (parent?.type === 'TSSatisfiesExpression') {
    return true
  }

  if (parent?.type === 'VariableDeclarator') {
    return Boolean(parent.id.typeAnnotation)
  }

  return parent?.type === 'CallExpression' && Boolean(memberPath(parent.callee)?.endsWith('.of'))
}

export const typedEffectFnParametersRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description:
        'Keep Effect.fn parameters typed: without an annotation or a contextual type they are any, with no compiler error.',
    },
    schema: [],
    messages: {
      untyped:
        'This parameter is silently any. Close the returned object with satisfies, define the method inside Tag.of({...}), or annotate the parameter.',
    },
  },
  create(context) {
    return {
      CallExpression(node) {
        const [implementation] = node.arguments

        if (
          !isFunctionBuilder(node.callee) ||
          (implementation?.type !== 'FunctionExpression' &&
            implementation?.type !== 'ArrowFunctionExpression')
        ) {
          return
        }

        const untyped = implementation.params.find(parameter => !isAnnotated(parameter))

        if (untyped && !receivesContextualType(node)) {
          context.report({ node: untyped, messageId: 'untyped' })
        }
      },
    }
  },
})
