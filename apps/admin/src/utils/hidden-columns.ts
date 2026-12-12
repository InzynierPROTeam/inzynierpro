const separator = ','

export const parseHiddenColumns = (hidden: string | undefined, hideable: ReadonlyArray<string>) => {
  const requested = hidden?.split(separator) ?? []

  return hideable.filter(column => requested.includes(column))
}

export const formatHiddenColumns = (hidden: ReadonlyArray<string>) =>
  hidden.length === 0 ? undefined : hidden.join(separator)
