import { copyFile, lstat, mkdir, readdir, readlink, realpath, symlink } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join, relative, resolve } from 'node:path'

import { nodeFileTrace } from '@vercel/nft'

const usage = 'Usage: TraceRuntime.ts <workspace root> <output directory> <entry file>...'
const [rootArgument, outArgument, ...entries] = process.argv.slice(2)

if (rootArgument === undefined || outArgument === undefined || entries.length === 0) {
  throw new Error(usage)
}

const root = resolve(rootArgument)
const out = resolve(outArgument)
const backend = join(root, 'packages/backend')

// EXTERNAL: The migrator discovers migration files at runtime, outside node-file-trace analysis.
const migrationFolder = join(backend, 'dist/database/migrations')

const migrations = (await readdir(migrationFolder))
  .filter(file => file.endsWith('.js'))
  .map(file => join(migrationFolder, file))

const { fileList } = await nodeFileTrace(
  [...entries.map(entry => join(root, entry)), ...migrations],
  { base: root },
)

const files = new Set(fileList)

const addPackageFile = async (fromPackage: string, specifier: string) => {
  const file = createRequire(join(fromPackage, 'package.json')).resolve(specifier)
  const parts = specifier.split('/')
  const name = specifier.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0]!
  const link = join(fromPackage, 'node_modules', name)

  const linked = await lstat(link).then(
    stats => stats.isSymbolicLink(),
    () => false,
  )

  const packageRoot = linked ? await realpath(link) : fromPackage

  files.add(relative(root, file))
  files.add(relative(root, join(packageRoot, 'package.json')))

  if (linked) {
    files.add(relative(root, link))
  }
}

// EXTERNAL: node-file-trace does not discover the email theme CSS resolved through package exports.
const email = join(root, 'packages/email')

await addPackageFile(email, '@inzpro/ui/theme.css')

await addPackageFile(email, '@inzpro/email/theme.css')

await addPackageFile(backend, 'pdfjs-dist/legacy/build/pdf.worker.mjs')

const pdfjs = createRequire(join(backend, 'package.json')).resolve('pdfjs-dist/package.json')
const pdfFonts = join(dirname(pdfjs), 'standard_fonts')

for (const name of await readdir(pdfFonts)) {
  files.add(relative(root, join(pdfFonts, name)))
}

for (const file of files) {
  const source = join(root, file)
  const target = join(out, file)
  const stats = await lstat(source)

  if (stats.isDirectory()) {
    continue
  }

  await mkdir(dirname(target), { recursive: true })

  if (stats.isSymbolicLink()) {
    await symlink(await readlink(source), target)
  } else {
    await copyFile(source, target)
  }
}

console.log(`Copied ${files.size} runtime files to ${out}`)
