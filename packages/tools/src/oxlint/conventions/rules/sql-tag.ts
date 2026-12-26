import type { ESTree } from '@oxlint/plugins'
import { Predicate } from 'effect'

export const isSqlTag = (tag: ESTree.Expression) => {
  if (tag.type === 'Identifier') {
    return tag.name === 'sql'
  }

  return (
    tag.type === 'CallExpression' &&
    tag.callee.type === 'MemberExpression' &&
    tag.callee.object.type === 'Identifier' &&
    tag.callee.object.name === 'Table' &&
    tag.callee.property.type === 'Identifier' &&
    tag.callee.property.name === 'expression'
  )
}

export const rawFragments = new Set(['sql.literal', 'sql.unsafe'])

export const constantTexts = (node: ESTree.Node): ReadonlyArray<string> | undefined => {
  if (node.type === 'Literal') {
    return Predicate.isString(node.value) ? [node.value] : undefined
  }

  if (node.type === 'ConditionalExpression') {
    const consequent = constantTexts(node.consequent)
    const alternate = constantTexts(node.alternate)

    return consequent && alternate ? [...consequent, ...alternate] : undefined
  }

  return node.type === 'TemplateLiteral' && node.expressions.length === 0
    ? node.quasis.map(quasi => quasi.value.raw)
    : undefined
}
