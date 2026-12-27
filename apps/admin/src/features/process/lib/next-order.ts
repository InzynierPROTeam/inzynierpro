export const nextOrder = (records: ReadonlyArray<{ sortOrder: number }>) =>
  Math.max(0, ...records.map(({ sortOrder }) => sortOrder)) + 1
