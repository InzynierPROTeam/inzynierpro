import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'

const repositoryIgnoresOnly = '--exclude-per-directory=.gitignore'
const outputLimit = 64_000_000

export const gitFiles = (root: string, options: ReadonlyArray<string>) =>
  execFileSync('git', ['ls-files', '-z', repositoryIgnoresOnly, ...options], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: outputLimit,
  })
    .split('\0')
    .filter(path => path !== '' && existsSync(join(root, path)))
