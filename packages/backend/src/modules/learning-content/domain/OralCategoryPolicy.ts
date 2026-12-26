export const ordersEvery = (current: ReadonlyArray<string>, ordered: ReadonlyArray<string>) => {
  const expected = new Set(current)

  return (
    ordered.length === current.length &&
    new Set(ordered).size === ordered.length &&
    ordered.every(id => expected.has(id))
  )
}

export const pathChanges = <Id extends string>(
  current: ReadonlyArray<Id>,
  chosen: ReadonlyArray<Id>,
) => {
  const before = new Set(current)
  const after = new Set(chosen)

  return {
    added: [...after].filter(id => !before.has(id)),
    removed: current.filter(id => !after.has(id)),
  }
}
