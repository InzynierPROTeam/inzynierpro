import type { ESTree } from '@oxlint/plugins'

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
