import type { ESTree } from '@oxlint/plugins'

export const memberPath = (node: ESTree.Node): string | undefined => {
  if (node.type === 'Identifier') {
    return node.name
  }

  if (node.type !== 'MemberExpression' || node.computed || node.property.type !== 'Identifier') {
    return
  }

  const owner = memberPath(node.object)

  return owner && owner + '.' + node.property.name
}
