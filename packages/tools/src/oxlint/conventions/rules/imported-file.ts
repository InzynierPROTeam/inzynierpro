import { dirname, resolve } from 'node:path'

import { backendAlias, backendSource } from '../../backend-source.ts'

const sourceRoot = (filename: string) => {
  const source = backendSource(filename)

  return source === undefined ? '' : filename.slice(0, -source.path.length)
}

export const importedFile = (filename: string, specifier: string) =>
  (specifier.startsWith(backendAlias)
    ? resolve(sourceRoot(filename), specifier.slice(backendAlias.length))
    : resolve(dirname(filename), specifier)
  ).replace(/\.js$/, '.ts')
