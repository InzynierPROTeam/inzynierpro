import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

import { afterAll } from 'vitest'

export const scratchBackend = (files: Readonly<Record<string, string>>) => {
  const scratch = mkdtempSync(join(tmpdir(), 'inzpro-backend-'))
  const source = (path: string) => join(scratch, 'packages/backend/src', path)

  for (const [path, code] of Object.entries(files)) {
    mkdirSync(dirname(source(path)), { recursive: true })
    writeFileSync(source(path), code)
  }

  afterAll(() => {
    rmSync(scratch, { recursive: true, force: true })
  })

  return source
}
