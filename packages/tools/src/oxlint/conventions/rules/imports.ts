import type { ESTree } from '@oxlint/plugins'

export const isTypeOnlyImport = (node: ESTree.ImportDeclaration) =>
  node.importKind === 'type' ||
  (node.specifiers.length > 0 &&
    node.specifiers.every(
      specifier => specifier.type === 'ImportSpecifier' && specifier.importKind === 'type',
    ))
