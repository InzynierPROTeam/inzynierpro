import { defineRule, type ESTree } from '@oxlint/plugins'
import { Predicate } from 'effect'

import { normalizedPath } from './path.ts'

const unremarkable = new Set([-1, 0, 1, 2])

const valueWrappers = new Set([
  'ArrayExpression',
  'ObjectExpression',
  'Property',
  'TSAsExpression',
  'TSSatisfiesExpression',
  'UnaryExpression',
])

const arithmetic = new Set(['+', '-', '*', '/', '**'])

const wrapsValue = (node: ESTree.Node) =>
  valueWrappers.has(node.type) ||
  (node.type === 'BinaryExpression' && arithmetic.has(node.operator))

const isModuleConstant = (declarator: ESTree.Node) =>
  declarator.parent?.type === 'VariableDeclaration' &&
  declarator.parent.kind === 'const' &&
  (declarator.parent.parent?.type === 'Program' ||
    declarator.parent.parent?.type === 'ExportNamedDeclaration')

const definesNamedValue = (literal: ESTree.Node) => {
  let child = literal
  let calls = 0

  while (child.parent) {
    const parent: ESTree.Node = child.parent

    if (parent.type === 'VariableDeclarator') {
      return isModuleConstant(parent)
    }

    if (parent.type === 'CallExpression' || parent.type === 'NewExpression') {
      calls += 1
    } else if (!wrapsValue(parent)) {
      return false
    }

    if (calls > 1) {
      return false
    }

    child = parent
  }

  return false
}

const namesItself = (node: ESTree.Node) =>
  node.parent?.type === 'TSLiteralType' ||
  node.parent?.type === 'TSEnumMember' ||
  (node.parent?.type === 'AssignmentPattern' && node.parent.right === node) ||
  (node.parent?.type === 'MemberExpression' && node.parent.property === node)

export const noMagicNumbersRule = defineRule({
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      magic:
        'Name this number: a module constant in the file or package that owns the value, shared by every place that depends on it.',
    },
  },
  create(context) {
    if (/\.(test|spec)\.[cm]?[jt]sx?$/.test(normalizedPath(context.filename))) {
      return {}
    }

    return {
      Literal(node) {
        if (!Predicate.isNumber(node.value)) {
          return
        }

        const negated = node.parent.type === 'UnaryExpression' && node.parent.operator === '-'

        const signed: ESTree.Node = negated ? node.parent : node

        if (
          !unremarkable.has(negated ? -node.value : node.value) &&
          !namesItself(signed) &&
          !definesNamedValue(signed)
        ) {
          context.report({ node: signed, messageId: 'magic' })
        }
      },
    }
  },
})
