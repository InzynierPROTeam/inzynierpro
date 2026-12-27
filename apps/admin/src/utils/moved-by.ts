export const movedBy = <Item>(items: ReadonlyArray<Item>, index: number, offset: number) => {
  const moved = [...items]
  const [item] = moved.splice(index, 1)

  if (item !== undefined) {
    moved.splice(index + offset, 0, item)
  }

  return moved
}
