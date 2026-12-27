import type { SyllabusListedItem } from '@inzpro/api-contracts/modules/syllabi/responses'
import { readCitation } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { actSyllabusItem } from '@inzpro/domain/modules/learning-content/syllabus'
import { Badge } from '@inzpro/ui/components/badge'
import { Link } from '@tanstack/react-router'
import { Option } from 'effect'
import { m } from '~admin/paraglide/messages.js'

import type { InterpretationItem } from '../lib/interpretation'
import { buildStatusNames } from '../utils'

type BuildStatusProps = {
  item: InterpretationItem
  listed: ReadonlyArray<SyllabusListedItem>
}

export const BuildStatus = ({ item, listed }: BuildStatusProps) => {
  if (item.kind !== actSyllabusItem) {
    return null
  }

  const identifier = Option.getOrUndefined(readCitation(item.citation))

  const build = listed.find(
    candidate =>
      candidate.target.kind === actSyllabusItem && candidate.target.identifier === identifier,
  )?.build

  if (!build) {
    return null
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-2 px-4 pb-2 sm:py-2">
      <Badge variant="outline">{buildStatusNames[build.status]()}</Badge>
      {build.editionId && (
        <Link
          className="text-sm underline"
          to="/sources/editions/$editionId"
          params={{ editionId: build.editionId }}
        >
          {m['syllabi.openEdition']()}
        </Link>
      )}
    </span>
  )
}
