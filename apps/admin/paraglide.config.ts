import type { CompilerOptions } from '@inlang/paraglide-js'

import { urlPatterns } from './src/utils/pathnames.ts'

export const localeCookieName = 'inzynierpro-admin.locale'

export const paraglideOptions: CompilerOptions = {
  project: './project.inlang',
  outdir: './src/paraglide',
  outputStructure: 'message-modules',
  emitTsDeclarations: true,
  cookieName: localeCookieName,
  strategy: ['url', 'cookie', 'preferredLanguage', 'baseLocale'],
  urlPatterns,
}
