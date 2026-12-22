import type { ESTree } from '@oxlint/plugins'

const runners = ['it', 'test', 'describe']

export const testChain = (expression: ESTree.Expression) => {
  const members: Array<string> = []
  let current: ESTree.Expression = expression

  while (true) {
    if (
      current.type === 'MemberExpression' &&
      !current.computed &&
      current.property.type === 'Identifier'
    ) {
      members.push(current.property.name)
      current = current.object
    } else if (current.type === 'CallExpression') {
      current = current.callee
    } else if (current.type === 'TaggedTemplateExpression') {
      current = current.tag
    } else {
      break
    }
  }

  if (current.type !== 'Identifier' || !runners.includes(current.name)) {
    return undefined
  }

  return { runner: current.name, members }
}

export const completeTestCall = (node: ESTree.CallExpression) => {
  const { parent } = node
  const continued = parent.type === 'CallExpression' && parent.callee === node

  return continued || parent.type === 'MemberExpression' ? undefined : testChain(node.callee)
}

export const enabledOptions = (node: ESTree.CallExpression) =>
  node.arguments.flatMap(argument =>
    argument.type === 'ObjectExpression'
      ? argument.properties.flatMap(property =>
          property.type === 'Property' &&
          property.key.type === 'Identifier' &&
          !(property.value.type === 'Literal' && property.value.value === false)
            ? [property.key.name]
            : [],
        )
      : [],
  )
