import type { GuidelinesVersion } from '@inzpro/api-contracts/modules/editorial-guidelines/responses'
import { RichText } from '@inzpro/ui/components/rich-text'
import { m } from '~admin/paraglide/messages.js'

import { versionMeta } from '../utils'

type GuidelinesVersionViewProps = {
  version: GuidelinesVersion
}

export const GuidelinesVersionView: React.FC<GuidelinesVersionViewProps> = ({ version }) => (
  <article className="flex min-w-0 flex-col gap-3 [overflow-wrap:anywhere]">
    <header className="flex flex-col gap-1">
      <h3 className="font-semibold">{m['guidelines.version']({ number: version.number })}</h3>
      <p className="text-muted-foreground text-sm">{versionMeta(version)}</p>
      <p className="text-sm">{version.changeNote}</p>
    </header>
    <RichText
      content={version.content}
      assets={[]}
      size="compact"
    />
  </article>
)
