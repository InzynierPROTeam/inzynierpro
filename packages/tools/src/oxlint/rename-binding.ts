import type { Context, ESTree, Fix, Fixer, Scope, Variable } from '@oxlint/plugins'

type Reference = Variable['references'][number]

const declaredBetween = (
  context: Context,
  node: ESTree.Node,
  name: string,
  alreadyImported: boolean,
) => {
  let scope: Scope | null = context.sourceCode.getScope(node)

  while (scope !== null) {
    if (scope.set.has(name) && !(alreadyImported && scope.type === 'module')) {
      return true
    }

    scope = scope.upper
  }

  return false
}

const isExported = (reference: Reference) => reference.identifier.parent.type === 'ExportSpecifier'

export const canRenameReferences = (
  context: Context,
  variable: Variable,
  name: string,
  alreadyImported = false,
) =>
  variable.references.every(
    reference =>
      !isExported(reference) &&
      !declaredBetween(context, reference.identifier, name, alreadyImported),
  )

export const replaceReferences = (
  fixer: Fixer,
  variable: Variable,
  replacement: string,
): Array<Fix> =>
  variable.references.flatMap(({ identifier, init }) => {
    if (init) {
      return []
    }

    const { parent } = identifier
    const shorthand = parent.type === 'Property' && parent.shorthand

    return [
      fixer.replaceTextRange(
        [identifier.range[0], identifier.range[0] + identifier.name.length],
        shorthand ? `${identifier.name}: ${replacement}` : replacement,
      ),
    ]
  })
