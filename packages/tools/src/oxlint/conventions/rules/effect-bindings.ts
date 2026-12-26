import type { ESTree } from '@oxlint/plugins'

const effectModule = 'effect/Effect'

export const effectBindings = () => {
  const namespaces = new Set(['Effect'])
  const named = new Map<string, string>()

  const member = (node: ESTree.Node) => {
    if (node.type === 'Identifier') {
      return named.get(node.name)
    }

    return node.type === 'MemberExpression' &&
      node.object.type === 'Identifier' &&
      namespaces.has(node.object.name) &&
      node.property.type === 'Identifier'
      ? node.property.name
      : undefined
  }

  const collect = (node: ESTree.ImportDeclaration) => {
    const imports: Array<{ readonly node: ESTree.Node; readonly name: string }> = []

    if (node.importKind === 'type') {
      return imports
    }

    for (const specifier of node.specifiers) {
      if (node.source.value === effectModule) {
        if (specifier.type === 'ImportNamespaceSpecifier') {
          namespaces.add(specifier.local.name)
        } else if (specifier.type === 'ImportSpecifier' && specifier.importKind !== 'type') {
          const name =
            specifier.imported.type === 'Identifier'
              ? specifier.imported.name
              : specifier.imported.value

          named.set(specifier.local.name, name)
          imports.push({ node: specifier, name })
        }
      } else if (
        node.source.value === 'effect' &&
        specifier.type === 'ImportSpecifier' &&
        specifier.imported.type === 'Identifier' &&
        specifier.imported.name === 'Effect'
      ) {
        namespaces.add(specifier.local.name)
      }
    }

    return imports
  }

  return { collect, member }
}
