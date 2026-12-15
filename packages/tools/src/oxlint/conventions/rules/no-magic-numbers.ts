import { defineRule, type ESTree } from '@oxlint/plugins'
import { Predicate } from 'effect'

import { normalizedPath } from './path.ts'

const kibibyte = 1024
const mebibyte = kibibyte * kibibyte

const isKibibyte = (node: ESTree.Node) => node.type === 'Literal' && node.value === kibibyte

const mebibyteFactors = (node: ESTree.BinaryExpression) => {
  if (
    node.operator === '**' &&
    isKibibyte(node.left) &&
    node.right.type === 'Literal' &&
    node.right.value === 2
  ) {
    return [node.left, node.right]
  }

  if (node.operator !== '*' || !isKibibyte(node.right)) {
    return
  }

  const left =
    node.left.type === 'BinaryExpression' && node.left.operator === '*'
      ? node.left.right
      : node.left

  return isKibibyte(left) ? [left, node.right] : undefined
}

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
      mebibyte: 'Use bytesPerMebibyte from @inzpro/domain/common/bytes for binary file sizes.',
      magic:
        'Name this number: a module constant in the file or package that owns the value, shared by every place that depends on it.',
    },
  },
  create(context) {
    const filename = normalizedPath(context.filename)
    const testFile = /\.(test|spec)\.[cm]?[jt]sx?$/.test(filename)
    const definesUnits = filename.endsWith('/packages/domain/src/common/bytes.ts')
    const reported = new WeakSet<ESTree.Node>()

    return {
      BinaryExpression(node) {
        if (definesUnits) {
          return
        }

        const factors = mebibyteFactors(node)

        if (!factors) {
          return
        }

        for (const factor of factors) {
          reported.add(factor)
        }

        context.report({ node, messageId: 'mebibyte' })
      },
      Literal(node) {
        if (!Predicate.isNumber(node.value) || reported.has(node)) {
          return
        }

        if (!definesUnits && node.value === mebibyte) {
          context.report({ node, messageId: 'mebibyte' })

          return
        }

        if (testFile) {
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
