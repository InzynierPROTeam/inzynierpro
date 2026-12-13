import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

import { repositoryRoot } from '~e2e/environment'

export const runApiScript = async (script: string, ...args: ReadonlyArray<string>) => {
  const { stdout } = await promisify(execFile)(
    'pnpm',
    ['--silent', '--filter', '@inzpro/api', 'exec', 'tsx', `src/test/${script}.ts`, ...args],
    { cwd: repositoryRoot, env: { ...process.env, NODE_ENV: 'test' } },
  )

  return stdout.trim()
}
